import { beforeEach, describe, expect, mock, test } from "bun:test";

const mockPrisma = {
  collection: {
    create: mock(async () => ({
      id: "collection-1",
      name: "Test Collection",
      slug: "test-collection",
      createdAt: new Date(),
    })),

    findUnique: mock(async () => ({
      id: "collection-1",
    })),
  },

  document: {
    create: mock(async () => ({
      id: "document-1",
      title: "Test Document",
      content: "Test content",
      tags: ["test"],
      collectionId: "collection-1",
      isArchived: false,
      createdAt: new Date(),
    })),

    findUnique: mock(async () => ({
      id: "document-1",
      title: "Test Document",
      content: "Test content",
      tags: ["test"],
      collectionId: "collection-1",
      isArchived: false,
      createdAt: new Date(),
    })),

    findMany: mock(async () => []),

    update: mock(async () => ({
      id: "document-1",
      title: "Updated Document",
      content: "Test content",
      tags: ["test"],
      collectionId: "collection-1",
      isArchived: true,
      createdAt: new Date(),
    })),

    delete: mock(async () => ({
      id: "document-1",
    })),
  },
};

mock.module("../src/lib/prisma", () => ({
  prisma: mockPrisma,
}));

const { resolvers } = await import("../src/resolvers/index");

beforeEach(() => {
  mockPrisma.collection.create.mockClear();
  mockPrisma.collection.findUnique.mockClear();

  mockPrisma.document.create.mockClear();
  mockPrisma.document.findUnique.mockClear();
  mockPrisma.document.findMany.mockClear();
  mockPrisma.document.update.mockClear();
  mockPrisma.document.delete.mockClear();
});

describe("Collection resolvers", () => {
  test("createCollection creates a collection", async () => {
    const result = await resolvers.Mutation.createCollection(
      {},
      {
        input: {
          name: "Test Collection",
          slug: "test-collection",
        },
      },
    );

    expect(result.name).toBe("Test Collection");
    expect(result.slug).toBe("test-collection");

    expect(mockPrisma.collection.create).toHaveBeenCalled();
  });

  test("createCollection rejects malformed slug", async () => {
    await expect(
      resolvers.Mutation.createCollection(
        {},
        {
          input: {
            name: "Test Collection",
            slug: "Invalid Slug",
          },
        },
      ),
    ).rejects.toThrow(
      "Slug must contain only lowercase letters, numbers, and single hyphens between words",
    );

    expect(mockPrisma.collection.create).not.toHaveBeenCalled();
  });
});

describe("Document resolvers", () => {
  test("createDocument creates a document", async () => {
    const result = await resolvers.Mutation.createDocument(
      {},
      {
        input: {
          title: "Test Document",
          content: "Test content",
          tags: ["test"],
          collectionId: "collection-1",
        },
      },
    );

    expect(result.title).toBe("Test Document");
    expect(result.content).toBe("Test content");
    expect(result.tags).toEqual(["test"]);

    expect(mockPrisma.document.create).toHaveBeenCalled();
  });

  test("createDocument rejects an empty title", async () => {
    await expect(
      resolvers.Mutation.createDocument(
        {},
        {
          input: {
            title: "",
            content: "Valid content",
            tags: [],
            collectionId: "collection-1",
          },
        },
      ),
    ).rejects.toThrow("Title cannot be empty");

    expect(mockPrisma.document.create).not.toHaveBeenCalled();
  });

  test("createDocument rejects empty content", async () => {
    await expect(
      resolvers.Mutation.createDocument(
        {},
        {
          input: {
            title: "Valid title",
            content: "",
            tags: [],
            collectionId: "collection-1",
          },
        },
      ),
    ).rejects.toThrow("Content cannot be empty");

    expect(mockPrisma.document.create).not.toHaveBeenCalled();
  });

  test("updateDocument updates a document", async () => {
    const result = await resolvers.Mutation.updateDocument(
      {},
      {
        id: "document-1",
        input: {
          title: "Updated Document",
          isArchived: true,
        },
      },
    );

    expect(result.title).toBe("Updated Document");
    expect(result.isArchived).toBe(true);

    expect(mockPrisma.document.update).toHaveBeenCalled();
  });

  test("deleteDocument deletes a document", async () => {
    const result = await resolvers.Mutation.deleteDocument(
      {},
      {
        id: "document-1",
      },
    );

    expect(result).toBe(true);

    expect(mockPrisma.document.delete).toHaveBeenCalledWith({
      where: {
        id: "document-1",
      },
    });
  });

  test("moveDocument moves a document to another collection", async () => {
    const result = await resolvers.Mutation.moveDocument(
      {},
      {
        id: "document-1",
        collectionId: "collection-2",
      },
    );

    expect(result.id).toBe("document-1");

    expect(mockPrisma.document.update).toHaveBeenCalledWith({
      where: {
        id: "document-1",
      },
      data: {
        collectionId: "collection-2",
      },
    });
  });
});