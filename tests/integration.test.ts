import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { prisma } from "../src/lib/prisma";
import { resolvers } from "../src/resolvers";

describe("PostgreSQL integration", () => {
  let collectionId: string;

  beforeAll(async () => {
    await prisma.document.deleteMany();
    await prisma.collection.deleteMany();
  });

  afterAll(async () => {
    await prisma.document.deleteMany();
    await prisma.collection.deleteMany();
    await prisma.$disconnect();
  });

  test("creates a collection and document in PostgreSQL", async () => {
    const collection = await resolvers.Mutation.createCollection(
      {},
      {
        input: {
          name: "Integration Test Collection",
          slug: "integration-test-collection",
        },
      },
    );

    collectionId = collection.id;

    expect(collection.name).toBe("Integration Test Collection");
    expect(collection.slug).toBe("integration-test-collection");

    const document = await resolvers.Mutation.createDocument(
      {},
      {
        input: {
          title: "Integration Test Document",
          content: "This document is stored in PostgreSQL",
          tags: ["integration", "postgres"],
          collectionId,
        },
      },
    );

    expect(document.title).toBe("Integration Test Document");
    expect(document.collectionId).toBe(collectionId);

    const storedDocument = await prisma.document.findUnique({
      where: {
        id: document.id,
      },
    });

    expect(storedDocument).not.toBeNull();
    expect(storedDocument?.title).toBe("Integration Test Document");
    expect(storedDocument?.content).toBe(
      "This document is stored in PostgreSQL",
    );
  });
});