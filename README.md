# Loom

Visualize API call chains across Pre-Prod and Prod.

See [SPEC.md](SPEC.md) for the full design doc.

## Layout

```
backend/   Spring Boot 4 + Java 21 + JPA + Postgres
frontend/  Vite + React + TypeScript + React Flow + Tailwind
```

## Backend

Schema: `gp_tools` (shared with other tools). Table prefix: `loom_`.

```bash
# Postgres must be running. Default connection: jdbc:postgresql://localhost:5432/gp_tools
# Override via env vars: DB_URL, DB_USER, DB_PASSWORD.
createdb gp_tools

cd backend
./mvnw spring-boot:run
# REST API on http://localhost:8080/api
```

Flyway runs on startup and creates the `gp_tools` schema if missing, then applies `V1__init.sql`.

## Frontend

```bash
cd frontend
npm install
npm run dev
# UI on http://localhost:5173, proxies /api to the backend on :8080
```

## REST API surface

| Method | Path | Notes |
|---|---|---|
| GET    | `/api/nodes?q=&type=` | List nodes (fuzzy by name) |
| GET    | `/api/nodes/{id}` | Detail + paths grouped by env |
| POST   | `/api/nodes` | Create |
| PUT    | `/api/nodes/{id}` | Update |
| DELETE | `/api/nodes/{id}` | Cascade delete |
| GET    | `/api/paths?env=&nodeId=&q=` | List paths in an env |
| POST/PUT/DELETE | `/api/paths{/id}` | CRUD |
| GET    | `/api/edges?env=&fromPathId=&toPathId=&tag=` | List edges |
| POST/PUT/DELETE | `/api/edges{/id}` | CRUD; validates env consistency |
| GET    | `/api/search?env=&q=` | Fuzzy across node name + path |
| GET    | `/api/graph?env=&centerPathId=&depth=2` | BFS, gateway nodes are transparent |
| GET    | `/api/graph/tag?env=&name=` | Subgraph by tag |
| GET    | `/api/tags?env=` | Distinct tag list |
