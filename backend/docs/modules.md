# Modules

Java package map under `com.acme.loom`. One responsibility per package — controllers don't talk to JPA, repositories don't know about DTOs.

```
com.acme.loom
├── LoomApplication              ── @SpringBootApplication entry point
├── config
│   └── WebConfig                ── CORS for the Vite dev server (localhost:5173)
├── api                          ── REST layer (thin)
│   ├── ProjectController        ── /api/projects
│   ├── NodeController           ── /api/nodes
│   ├── PathController           ── /api/paths
│   ├── EdgeController           ── /api/edges
│   ├── SearchController         ── /api/search
│   ├── GraphController          ── /api/graph, /api/graph/tag
│   ├── TagController            ── /api/tags
│   └── GlobalExceptionHandler   ── maps domain exceptions → HTTP status
├── domain                       ── JPA entities + value types
│   ├── Environment              ── enum: preprod | prod
│   ├── NodeType                 ── string constants + isPassthrough(...)
│   ├── ProjectEntity
│   ├── NodeEntity
│   ├── PathEntity
│   └── EdgeEntity
├── repo                         ── Spring Data JPA
│   ├── ProjectRepository
│   ├── NodeRepository           ── trigram fuzzy search via @Query
│   ├── PathRepository
│   └── EdgeRepository           ── jsonb tag queries
├── service                      ── domain logic
│   ├── GraphService             ── BFS with gateway transparency
│   ├── SearchService            ── unified fuzzy search across node+path
│   ├── ValidationService        ── edge env-consistency
│   └── Mapper                   ── Entity ↔ DTO
└── dto                          ── request/response records
    ├── ProjectDto
    ├── NodeDto, NodeDetailDto
    ├── PathDto
    ├── EdgeDto
    ├── GraphDto                 ── nodes + paths + edges + center
    ├── SearchHitDto
    └── CreateRequests           ── nested records for create/update bodies
```

## Module dependency direction

```mermaid
flowchart TD
  api[api/*Controller] --> service[service/*Service]
  api -.uses.-> dto[dto/*]
  service --> repo[repo/*Repository]
  service --> domain[domain/*Entity]
  service -.maps via.-> Mapper
  repo --> domain
  domain --> PG[(Postgres)]
```

Strict: `api` never imports from `repo`; `repo` never imports from `dto`. `service.Mapper` is the only thing allowed to know both `domain` and `dto`.

## Resources

```
src/main/resources/
├── application.yml              ── DB connection, JPA, Flyway config
└── db/migration/
    ├── V1__init.sql             ── core schema (node, path, edge)
    └── V2__add_project.sql      ── adds loom_project + project_id on loom_node
```

Flyway is append-only — never modify a migration that has been applied anywhere. New schema changes ship as `V3__*.sql`, `V4__*.sql`, etc.
