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
## Tradeoffs

The implementation intentionally favors a simple design that matches the assignment scope:

- PostgreSQL is used directly through Prisma without adding a caching layer or search service.
- Substring search uses PostgreSQL text matching instead of introducing a dedicated search engine.
- Resolver unit tests mock Prisma to isolate business behavior, while the integration test uses the real Dockerized PostgreSQL database.
- Cursor pagination uses the document ID together with deterministic ordering, keeping pagination simple without introducing additional pagination infrastructure.
- Authentication, RBAC, caching, deployment, and other infrastructure are intentionally excluded because they are outside the requested scope.