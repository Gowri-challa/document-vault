import { createSchema, createYoga } from "graphql-yoga";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { resolvers } from "./resolvers";
import "./lib/prisma";

const schemaPath = join(import.meta.dir, "schema", "schema.graphql");
const typeDefs = readFileSync(schemaPath, "utf8");

const schema = createSchema({
  typeDefs,
  resolvers,
});

const yoga = createYoga({
  schema,
});

Bun.serve({
  port: 4000,
  fetch: yoga,
});

console.log("GraphQL server running at http://localhost:4000/graphql");