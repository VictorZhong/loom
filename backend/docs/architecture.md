# Architecture

## Big picture

Loom is a single-tier Spring Boot service backed by Postgres. It exposes a REST API; the frontend is a separate SPA served (in dev) by Vite, or (in prod) as static assets out of the same jar.

```mermaid
flowchart LR
  subgraph Browser
    UI[React + React Flow SPA]
  end

  subgraph "loom-backend (Spring Boot 4 + Java 21)"
    REST[REST controllers<br/>com.acme.loom.api]
    SVC[Services<br/>GraphService / SearchService / ValidationService]
    REPO[Spring Data JPA repositories]
    FW[Flyway migrations]
  end

  subgraph "Postgres (schema: gp_tools)"
    PRJ[(loom_project)]
    NODE[(loom_node)]
    PATH[(loom_path)]
    EDGE[(loom_edge)]
  end

  UI -- HTTP/JSON --> REST
  REST --> SVC
  SVC --> REPO
  REPO --> PRJ
  REPO --> NODE
  REPO --> PATH
  REPO --> EDGE
  FW -. boot-time migration .-> PRJ
  FW -. boot-time migration .-> NODE
  FW -. boot-time migration .-> PATH
  FW -. boot-time migration .-> EDGE
```

## Layering

```
HTTP boundary  →  api/*Controller      thin: parse params, delegate, map to DTO
Domain logic   →  service/*Service     BFS, search, validation, transactions
Persistence    →  repo/*Repository     Spring Data JPA + native queries for trigram
Storage        →  Postgres + Flyway
```

The controllers know about DTOs; the services and repositories deal in JPA entities. The boundary between them is `service/Mapper.java`.

## Schema sharing

The Postgres schema `gp_tools` is shared with other internal tools. To avoid name collisions, every Loom table is prefixed with `loom_`. Migrations live in `db/migration/V*_*.sql` and Flyway's configuration in `application.yml` pins it to the `gp_tools` schema (`default-schema`, `schemas`, `create-schemas: true`).

## Multi-environment per project

A **project** is the top-level container. Each project has two isolated **environments** (`preprod`, `prod`). Nodes belong to a project; paths and edges are environment-scoped within a node. Two projects with the same downstream service are modeled as two separate `loom_node` rows — they never share state.

## Gateway transparency

The defining trait of Loom's graph traversal: nodes of `type = 'gateway'` do not consume traversal depth. The BFS in `GraphService` lets the caller request `depth=N` and gateway hops "pass through" without counting against the budget. See [sequence-diagrams.md](sequence-diagrams.md) for the concrete flow.

## Concurrency / transactions

All write endpoints execute under Spring Data's default per-request transaction. Edge environment-consistency is enforced in `ValidationService` before the insert/update, so a malformed edge never reaches the DB. Uniqueness collisions surface as 409 via `GlobalExceptionHandler`.
