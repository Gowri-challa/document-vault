import { GraphQLError } from "graphql";
import { Prisma } from "../../generated/prisma/client";
import { prisma } from "../lib/prisma";

type CreateCollectionInput = {
  name: string;
  slug: string;
};

type CreateDocumentInput = {
  title: string;
  content: string;
  tags?: string[] | null;
  collectionId: string;
};

type UpdateDocumentInput = {
  title?: string | null;
  content?: string | null;
  tags?: string[] | null;
  isArchived?: boolean | null;
};

type DocumentsArgs = {
  collectionId?: string | null;
  search?: string | null;
  isArchived?: boolean | null;
  take?: number | null;
  cursor?: string | null;
};

type CollectionArgs = {
  id: string;
};

type UpdateDocumentArgs = {
  id: string;
  input: UpdateDocumentInput;
};

type DeleteDocumentArgs = {
  id: string;
};

type MoveDocumentArgs = {
  id: string;
  collectionId: string;
};

type CreateCollectionArgs = {
  input: CreateCollectionInput;
};

type CreateDocumentArgs = {
  input: CreateDocumentInput;
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function requireNonEmpty(value: string, fieldName: string): string {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    throw new GraphQLError(`${fieldName} cannot be empty`, {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  return trimmed;
}

function validateSlug(slug: string): string {
  const normalizedSlug = slug.trim();

  if (!SLUG_PATTERN.test(normalizedSlug)) {
    throw new GraphQLError(
      "Slug must contain only lowercase letters, numbers, and single hyphens between words",
      {
        extensions: {
          code: "BAD_USER_INPUT",
        },
      },
    );
  }

  return normalizedSlug;
}

function validateTake(take: number | null | undefined): number {
  if (take === null || take === undefined) {
    return 20;
  }

  if (!Number.isInteger(take) || take <= 0) {
    throw new GraphQLError("take must be a positive integer", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  if (take > 100) {
    throw new GraphQLError("take cannot be greater than 100", {
      extensions: {
        code: "BAD_USER_INPUT",
      },
    });
  }

  return take;
}

async function ensureCollectionExists(collectionId: string): Promise<void> {
  const collection = await prisma.collection.findUnique({
    where: {
      id: collectionId,
    },
    select: {
      id: true,
    },
  });

  if (!collection) {
    throw new GraphQLError("Collection not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }
}

async function getDocumentOrThrow(id: string) {
  const document = await prisma.document.findUnique({
    where: {
      id,
    },
  });

  if (!document) {
    throw new GraphQLError("Document not found", {
      extensions: {
        code: "NOT_FOUND",
      },
    });
  }

  return document;
}

function isPrismaKnownError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

export const resolvers = {
  Query: {
    collections: async () => {
      return prisma.collection.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });
    },

    collection: async (_parent: unknown, args: CollectionArgs) => {
      return prisma.collection.findUnique({
        where: {
          id: args.id,
        },
      });
    },

    documents: async (_parent: unknown, args: DocumentsArgs) => {
      const take = validateTake(args.take);

      const where: Prisma.DocumentWhereInput = {};

      if (args.collectionId) {
        where.collectionId = args.collectionId;
      }

      if (args.isArchived !== null && args.isArchived !== undefined) {
        where.isArchived = args.isArchived;
      }

      if (args.search && args.search.trim().length > 0) {
        const search = args.search.trim();

        where.OR = [
          {
            title: {
              contains: search,
              mode: "insensitive",
            },
          },
          {
            content: {
              contains: search,
              mode: "insensitive",
            },
          },
        ];
      }

      const documents = await prisma.document.findMany({
        where,
        orderBy: [
          {
            createdAt: "desc",
          },
          {
            id: "desc",
          },
        ],
        take: take + 1,
        ...(args.cursor
          ? {
              cursor: {
                id: args.cursor,
              },
              skip: 1,
            }
          : {}),
      });

      const hasNextPage = documents.length > take;
      const items = hasNextPage ? documents.slice(0, take) : documents;

      const nextCursor =
        hasNextPage && items.length > 0
          ? items[items.length - 1]!.id
          : null;

      return {
        items,
        nextCursor,
      };
    },
  },

  Collection: {
    documents: async (parent: { id: string }) => {
      return prisma.document.findMany({
        where: {
          collectionId: parent.id,
        },
        orderBy: [
          {
            createdAt: "desc",
          },
          {
            id: "desc",
          },
        ],
      });
    },
  },

  Mutation: {
    createCollection: async (
      _parent: unknown,
      args: CreateCollectionArgs,
    ) => {
      const name = requireNonEmpty(args.input.name, "Collection name");
      const slug = validateSlug(args.input.slug);

      try {
        return await prisma.collection.create({
          data: {
            name,
            slug,
          },
        });
      } catch (error: unknown) {
        if (isPrismaKnownError(error) && error.code === "P2002") {
          throw new GraphQLError("A collection with this slug already exists", {
            extensions: {
              code: "CONFLICT",
            },
          });
        }

        throw error;
      }
    },

    createDocument: async (
      _parent: unknown,
      args: CreateDocumentArgs,
    ) => {
      const title = requireNonEmpty(args.input.title, "Title");
      const content = requireNonEmpty(args.input.content, "Content");

      await ensureCollectionExists(args.input.collectionId);

      return prisma.document.create({
        data: {
          title,
          content,
          tags: args.input.tags ?? [],
          collectionId: args.input.collectionId,
        },
      });
    },

    updateDocument: async (
      _parent: unknown,
      args: UpdateDocumentArgs,
    ) => {
      await getDocumentOrThrow(args.id);

      const data: Prisma.DocumentUpdateInput = {};

      if (args.input.title !== undefined && args.input.title !== null) {
        data.title = requireNonEmpty(args.input.title, "Title");
      }

      if (args.input.content !== undefined && args.input.content !== null) {
        data.content = requireNonEmpty(args.input.content, "Content");
      }

      if (args.input.tags !== undefined && args.input.tags !== null) {
        data.tags = args.input.tags;
      }

      if (
        args.input.isArchived !== undefined &&
        args.input.isArchived !== null
      ) {
        data.isArchived = args.input.isArchived;
      }

      if (Object.keys(data).length === 0) {
        throw new GraphQLError("At least one field must be provided", {
          extensions: {
            code: "BAD_USER_INPUT",
          },
        });
      }

      return prisma.document.update({
        where: {
          id: args.id,
        },
        data,
      });
    },

    deleteDocument: async (
      _parent: unknown,
      args: DeleteDocumentArgs,
    ) => {
      await getDocumentOrThrow(args.id);

      await prisma.document.delete({
        where: {
          id: args.id,
        },
      });

      return true;
    },

    moveDocument: async (
      _parent: unknown,
      args: MoveDocumentArgs,
    ) => {
      await getDocumentOrThrow(args.id);
      await ensureCollectionExists(args.collectionId);

      return prisma.document.update({
        where: {
          id: args.id,
        },
        data: {
          collectionId: args.collectionId,
        },
      });
    },
  },
};