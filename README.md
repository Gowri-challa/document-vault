# Document Vault GraphQL API

A small Document Vault backend API built with Bun, TypeScript, GraphQL Yoga, PostgreSQL, and Prisma.

## Features

- Create and manage collections
- Create, update, delete, and move documents
- Fetch collections with nested documents
- Search documents by substring in title or content
- Filter documents by collection and archived state
- Cursor-based document pagination using `take` and `cursor`
- Validation for empty titles, empty content, and malformed slugs
- Resolver unit tests
- PostgreSQL integration test

## Tech Stack

- Bun
- TypeScript (strict mode)
- GraphQL Yoga
- GraphQL schema-first using `.graphql`
- PostgreSQL 17
- Prisma
- Docker Compose
- Bun Test

## Project Structure

```text
document-vault/
├── src/
│   ├── lib/
│   │   └── prisma.ts
│   ├── resolvers/
│   │   └── index.ts
│   ├── schema/
│   │   └── schema.graphql
│   └── server.ts
├── tests/
│   ├── integration.test.ts
│   └── resolvers.test.ts
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── docker-compose.yml
├── prisma.config.ts
├── package.json
├── tsconfig.json
└── README.md