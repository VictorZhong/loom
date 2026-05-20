# ER Diagram

Tables live in Postgres schema `gp_tools`. Every Loom table is prefixed `loom_`.

```mermaid
erDiagram
  loom_project ||--o{ loom_node : "has many"
  loom_node    ||--o{ loom_path : "exposes (per env)"
  loom_path    ||--o{ loom_edge : "fromPath"
  loom_path    ||--o{ loom_edge : "toPath"

  loom_project {
    bigserial id PK
    varchar   name UK
    text      description
    timestamp created_at
    varchar   created_by
    timestamp updated_at
    varchar   updated_by
  }

  loom_node {
    bigserial id PK
    bigint    project_id FK
    varchar   name "UQ per project"
    varchar   type "api | gateway"
    varchar   color "8 preset keys"
    varchar   owner
    varchar   support_contact
    varchar   git_repo
    text      description
    timestamp created_at
    varchar   created_by
    timestamp updated_at
    varchar   updated_by
  }

  loom_path {
    bigserial id PK
    bigint    node_id FK
    varchar   environment "preprod | prod"
    varchar   path
    varchar   method
    text      description
    timestamp created_at
    varchar   created_by
    timestamp updated_at
    varchar   updated_by
  }

  loom_edge {
    bigserial id PK
    varchar   environment "must match both paths"
    bigint    from_path_id FK
    bigint    to_path_id FK
    varchar   config_file "in CALLER repo"
    jsonb     tags "string array, indexed GIN"
    text      notes
    timestamp created_at
    varchar   created_by
    timestamp updated_at
    varchar   updated_by
  }
```

## Constraints

| Constraint | Where |
|---|---|
| `loom_project.name` globally unique | DB unique |
| `loom_node (project_id, name)` unique | DB unique — names only need uniqueness inside a project |
| `loom_path (node_id, environment, path, method)` unique | DB unique |
| `loom_edge (environment, from_path_id, to_path_id)` unique | DB unique — at most one edge between the same two paths |
| `edge.environment == from_path.environment == to_path.environment` | App-level (`ValidationService`) |
| `from_path_id != to_path_id` | App-level (`ValidationService`) |
| All FKs `ON DELETE CASCADE` | DB |

## Indexes

| Index | Purpose |
|---|---|
| `idx_loom_node_project` | Project-scoped node lookups |
| `idx_loom_path_env_node` | List paths under a node in an env |
| `idx_loom_edge_env_from` / `idx_loom_edge_env_to` | BFS lookups by from/to path |
| `idx_loom_node_name_trgm` / `idx_loom_path_path_trgm` | pg_trgm trigram fuzzy search |
| `idx_loom_edge_tags` | GIN on JSONB `tags` for tag filtering |
