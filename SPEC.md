# Loom — Handoff Spec

> A tool to visualize and curate API call chains across Pre-Prod and Prod.

---

## 1. Overview

### Problem
Our team owns a mesh of APIs that call each other, internal gateways (which rewrite paths to real backend URLs in config files), and downstream services owned by other teams. The actual call graph is opaque — debugging "who calls what, through which gateway path, in which environment" requires grepping multiple repos and gateway YAMLs.

### Solution
A web tool where users:
- Curate a graph of **Nodes** (our APIs, gateways, external services) and the **Paths** they expose
- Manually maintain **Edges** = `(from path) → (to path)` mappings
- Filter and search the graph; click a node/path to focus on its upstream and downstream
- Tag edges to group them under business flows (e.g. `checkout-flow`, `refund-flow`)

Two environments (Pre-Prod, Prod) are isolated: same node, possibly different paths and downstream targets.

### Non-goals (v1)
- No auth, no per-user permissions (anyone can edit)
- No DB / Redis as nodes (only API and gateway types)
- No auto-discovery from repos (everything is manual CRUD)
- No history / audit trail beyond `created_at` / `updated_at`

---

## 2. Tech Stack

### Backend
- **Java 21**
- **Spring Boot 4** (REST controllers, validation)
- **Spring Data JPA**
- **Postgres 15+** (pg_trgm extension required)
- **Flyway** (migrations)

### Frontend
- **Vite + React 18 + TypeScript**
- **Tailwind CSS**
- **shadcn/ui** (Radix-based components)
- **React Flow 11** (graph rendering)
- **TanStack Query** (server state)
- **Zustand** (local UI state — selected node, expanded nodes, etc.)

### Deployment
Out of scope. Frontend `npm run build` → static assets served from Spring Boot `src/main/resources/static/`. Single jar. (Not in v1 scope — backend and frontend can run separately during dev.)

---

## 3. Data Model

### Tables (Postgres DDL)

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Node metadata: shared across environments
CREATE TABLE node (
  id              BIGSERIAL PRIMARY KEY,
  name            VARCHAR(200) NOT NULL UNIQUE,
  type            VARCHAR(40)  NOT NULL,    -- 'api' | 'gateway' (extensible later: 'db', 'redis', ...)
  color           VARCHAR(20)  NOT NULL DEFAULT 'slate',
                                            -- one of: slate, blue, green, amber, red, purple, pink, teal
  owner           VARCHAR(200),
  support_contact VARCHAR(500),
  git_repo        VARCHAR(500),
  description     TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT now(),
  created_by      VARCHAR(100),
  updated_at      TIMESTAMP NOT NULL DEFAULT now(),
  updated_by      VARCHAR(100)
);

-- Path: per-environment endpoint on a node
CREATE TABLE path (
  id          BIGSERIAL PRIMARY KEY,
  node_id     BIGINT NOT NULL REFERENCES node(id) ON DELETE CASCADE,
  environment VARCHAR(10) NOT NULL,         -- 'preprod' | 'prod'
  path        VARCHAR(500) NOT NULL,
  method      VARCHAR(10),                  -- 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | NULL
  config_file VARCHAR(500),                 -- where in the repo this path is defined
  description TEXT,
  created_at  TIMESTAMP NOT NULL DEFAULT now(), created_by VARCHAR(100),
  updated_at  TIMESTAMP NOT NULL DEFAULT now(), updated_by VARCHAR(100),
  UNIQUE (node_id, environment, path, method)
);

-- Edge: a path-to-path call relationship. Tags group edges into business flows.
-- App-level invariant: edge.environment MUST equal from_path.environment AND to_path.environment.
CREATE TABLE edge (
  id            BIGSERIAL PRIMARY KEY,
  environment   VARCHAR(10) NOT NULL,
  from_path_id  BIGINT NOT NULL REFERENCES path(id) ON DELETE CASCADE,
  to_path_id    BIGINT NOT NULL REFERENCES path(id) ON DELETE CASCADE,
  config_file   VARCHAR(500),
  tags          JSONB NOT NULL DEFAULT '[]'::jsonb,   -- string array, e.g. ["checkout-flow"]
  notes         TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now(), created_by VARCHAR(100),
  updated_at TIMESTAMP NOT NULL DEFAULT now(), updated_by VARCHAR(100),
  UNIQUE (environment, from_path_id, to_path_id)
);

CREATE INDEX idx_path_env_node  ON path(environment, node_id);
CREATE INDEX idx_edge_env_from  ON edge(environment, from_path_id);
CREATE INDEX idx_edge_env_to    ON edge(environment, to_path_id);
CREATE INDEX idx_node_name_trgm ON node USING gin (name gin_trgm_ops);
CREATE INDEX idx_path_path_trgm ON path USING gin (path gin_trgm_ops);
CREATE INDEX idx_edge_tags      ON edge USING gin (tags);
```

### Field reference

**Node**
| Field | Notes |
|---|---|
| `name` | Globally unique, human-readable (e.g. `order-service`) |
| `type` | `api` or `gateway`. Determines BFS semantics (gateway = transparent hop). Extensible. |
| `color` | One of 8 preset keys. Drives visual styling. User-editable. |
| `owner` | Team or person. Free text. |
| `support_contact` | Slack channel, email, etc. |
| `git_repo` | Repo URL. |
| `description` | Free text. |

**Path**
| Field | Notes |
|---|---|
| `environment` | `preprod` or `prod` |
| `path` | URL path, e.g. `/v1/orders` |
| `method` | HTTP method. Nullable when not applicable. |
| `config_file` | Repo-relative file where this path is defined or where its downstream is configured. |

**Edge**
| Field | Notes |
|---|---|
| `from_path_id`, `to_path_id` | Both must reside in the same `environment` as the edge itself. |
| `tags` | JSONB string array. One edge can carry multiple tags. Used for filtering. |
| `config_file` | Repo-relative file where this call is wired up. |
| `notes` | Free text. |

### Why model decisions

- **Node metadata is environment-shared.** Owner/repo don't change between envs. Halves maintenance.
- **Paths and edges are environment-scoped.** A gateway often rewrites to different backends in preprod vs prod.
- **Tags as JSONB array, not edge duplication.** "A calls B" is one fact; tags are views over it. Adding a new business flow = tagging existing edges, no duplicate rows.
- **`config_file` on both Path and Edge.** Path's `config_file` = where this endpoint is defined; Edge's `config_file` = where this call is wired (often a different file in the calling service or a gateway YAML).

---

## 4. REST API

Base path: `/api`. JSON in/out. Standard REST. Errors: `{ error: { code, message } }` with 4xx/5xx status.

### 4.1 Nodes

```
GET    /api/nodes
       query: ?q=<fuzzy>&type=<api|gateway>
       → Node[]

GET    /api/nodes/{id}
       → Node & { paths: { preprod: Path[], prod: Path[] } }

POST   /api/nodes
       body: { name, type, color?, owner?, support_contact?, git_repo?, description? }
       → Node

PUT    /api/nodes/{id}
       body: partial Node
       → Node

DELETE /api/nodes/{id}
       → 204  (cascades to paths and edges)
```

### 4.2 Paths

```
GET    /api/paths
       query: ?env=prod&nodeId=&q=<fuzzy>
       → Path[]

POST   /api/paths
       body: { node_id, environment, path, method?, config_file?, description? }
       → Path

PUT    /api/paths/{id}
       body: partial Path
       → Path

DELETE /api/paths/{id}
       → 204  (cascades to edges)
```

### 4.3 Edges

```
GET    /api/edges
       query: ?env=prod&fromPathId=&toPathId=&tag=
       → Edge[]

POST   /api/edges
       body: { environment, from_path_id, to_path_id, config_file?, tags?, notes? }
       → Edge
       Validation: from_path.environment == to_path.environment == environment

PUT    /api/edges/{id}
       body: partial Edge (including tags array, replaces wholesale)
       → Edge

DELETE /api/edges/{id}
       → 204
```

### 4.4 Search (fuzzy)

```
GET    /api/search
       query: ?env=prod&q=<fuzzy>
       → SearchHit[]
         where SearchHit = {
           type: 'node' | 'path',
           node: { id, name, type, color },
           path?: { id, path, method }
         }
       Matches on node.name OR path.path. Ranked by trigram similarity.
       Limit 20.
```

### 4.5 Graph (the core query)

```
GET    /api/graph
       query: ?env=prod&centerPathId=<id>&depth=2
       → {
           nodes: GraphNode[],
           paths: GraphPath[],
           edges: GraphEdge[],
           center: { pathId, nodeId }
         }
```

**Semantics**: BFS outward from `centerPathId` in both directions (upstream and downstream), up to `depth` hops. **Gateway nodes do not consume depth** — they are transparent. Concretely:

```java
void traverse(Path start, int maxDepth, Direction dir) {
  Queue<(Path next, int remainingDepth)> q;
  q.add(start, maxDepth);
  Set<Long> visited = {start.id};
  while (!q.empty()) {
    var (p, d) = q.poll();
    if (d <= 0) continue;
    for (Edge e : edgesFrom(p, dir, env)) {
      Path nextPath = (dir == DOWN) ? e.toPath() : e.fromPath();
      if (visited.contains(nextPath.id)) continue;
      visited.add(nextPath.id);
      result.add(edge=e, path=nextPath, node=nextPath.node());
      int nextDepth = (nextPath.node().type == 'gateway') ? d : d - 1;
      q.add(nextPath, nextDepth);
    }
  }
}
```

Default `depth=2`. Max depth `5` (safety cap).

### 4.6 Tags

```
GET    /api/tags
       query: ?env=prod
       → string[]   distinct tag names across all edges in env

GET    /api/graph/tag
       query: ?env=prod&name=checkout-flow
       → same shape as /api/graph
       Returns the subgraph of edges whose `tags` array contains `name`,
       plus their endpoint paths and nodes.
```

---

## 5. Frontend

### 5.1 Layout

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [Loom logo]  [Pre-Prod | Prod]  [🔍 Search…]  [Tag ▾]  [+ Node][+ Path][+ Edge]│
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│                                                                          │
│                       React Flow canvas                                  │
│                                                                          │
│                       (full-bleed)                                       │
│                                                                          │
│                                                  ┌─────────────────────┐│
│                                                  │ Detail Drawer       ││
│                                                  │ (slides in on click)││
│                                                  └─────────────────────┘│
│                              [zoom / fit]                       [minimap]│
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Visual design

**Node**: only one shape, **rounded rectangle** (`rounded-2xl`, border-2, white body, colored header strip). No diamond, no rectangle, no shape picker. Width ~260px.

**Color palette** (8 presets, user-selectable per node):

| Key | Header bg | Border | Accent dot | Mapped Tailwind |
|---|---|---|---|---|
| `slate` | `bg-slate-50` | `border-slate-300` | `bg-slate-400` | — |
| `blue` | `bg-blue-50` | `border-blue-300` | `bg-blue-500` | — |
| `green` | `bg-emerald-50` | `border-emerald-300` | `bg-emerald-500` | — |
| `amber` | `bg-amber-50` | `border-amber-300` | `bg-amber-500` | — |
| `red` | `bg-rose-50` | `border-rose-300` | `bg-rose-500` | — |
| `purple` | `bg-violet-50` | `border-violet-300` | `bg-violet-500` | — |
| `pink` | `bg-pink-50` | `border-pink-300` | `bg-pink-500` | — |
| `teal` | `bg-teal-50` | `border-teal-300` | `bg-teal-500` | — |

Persist as the enum key (not hex), so we can swap the actual swatch later without a migration.

**Edge**: orthogonal routing (right-angle, with subtle rounded corners). Use React Flow's smoothstep path. Custom edge component renders:
- the smoothstep path as the base
- a small animated SVG circle (`r=3.5`) traveling along the path via `<animateMotion>` to convey direction and "liveness"

```typescript
import { getSmoothStepPath, BaseEdge } from 'reactflow';

function FlowingEdge({ id, sourceX, sourceY, targetX, targetY,
                      sourcePosition, targetPosition, style, markerEnd, data }) {
  const [edgePath] = getSmoothStepPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
    borderRadius: 8,
  });
  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
      {!data?.dim && (
        <circle r={3.5} fill={style.stroke}>
          <animateMotion dur="2.4s" repeatCount="indefinite"
                         path={edgePath} rotate="auto" />
        </circle>
      )}
    </>
  );
}
```

Arrow at the target end (`MarkerType.ArrowClosed`). Stroke `#64748b` default; dimmed `#cbd5e1` at opacity 0.4 when search filter is active and edge is not in the matched set.

**Typography**: system sans, sizes from Tailwind (`text-xs`, `text-sm`, `text-[11px]` for path strings). Path strings rendered in `font-mono`.

### 5.3 Node card anatomy

```
┌─────────────────────────────────┐
│ [colored header strip]          │
│ ● order-service                 │   ← color dot + name
│ commerce-team                   │   ← owner (subtitle)
├─────────────────────────────────┤
│ [POST] /v1/orders               │   ← paths (when expanded)
│ [GET]  /v1/orders/{id}          │
│ [POST] /v1/orders/{id}/cancel   │
│                       collapse ▴│
└─────────────────────────────────┘
```

When **collapsed**: header strip only + button `"3 paths  expand ▾"`.
When **expanded**: full paths list, method badge color-coded (`GET`=blue, `POST`=green, `PUT`=amber, `DELETE`=rose, `PATCH`=violet).

### 5.4 Interaction spec

**Environment toggle** — switches the entire dataset. Changes URL query (`?env=prod`). Selection state resets.

**Search**
- Fuzzy match on `node.name` + `path.path`
- Autocomplete dropdown appears below input as user types
- Each row: `[type icon] [node name] · [method] [path]`
- Click row → focus the chosen path (or node), auto-expand its parent node, center camera, expand graph to depth=2 around it
- Esc / click outside closes dropdown

**Tag filter** — dropdown of all tag names. When set:
- Only edges with that tag are rendered
- Only nodes touching those edges are rendered
- The dot animation on edges stays on (signals "this is the filtered flow")

**Expand / collapse node**
- Click `expand ▾` / `collapse ▴` on the node card
- State persists per session (Zustand store)
- Toolbar has `Expand all` / `Collapse all`

**Click node** → opens detail drawer (right side, ~380px wide)
- Description, owner, support, git repo
- Paths list with `config_file` per path
- Upstream and downstream edges, each showing `node + method + path` for both ends, plus tag chips
- Actions: Edit, + Path, Delete

**Click empty space** → closes drawer.

**Edit forms** — modal dialogs (shadcn/ui `Dialog`):
- Node form: name, type (select), color (swatch picker showing the 8 presets), owner, support, git_repo, description
- Path form: node (select), environment (select), path, method (select), config_file, description
- Edge form: environment, from path (search + select), to path (search + select), config_file, tags (multi-select chip input with autocomplete from existing tags), notes

### 5.5 Component tree

```
<App>
  <QueryClientProvider>
    <TopBar>
      <Logo />
      <EnvironmentToggle />
      <SearchBox />
      <TagFilter />
      <ActionButtons />
    </TopBar>
    <GraphCanvas>
      <ReactFlow nodeTypes={{ card: NodeCard }} edgeTypes={{ flowing: FlowingEdge }}>
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
      <DetailDrawer />     // conditionally rendered
    </GraphCanvas>
    <Dialogs>              // node/path/edge create+edit, mounted via Zustand
      <NodeDialog />
      <PathDialog />
      <EdgeDialog />
    </Dialogs>
  </QueryClientProvider>
</App>
```

### 5.6 State management

- **Server state** (TanStack Query):
  - `useNodes()`, `useNode(id)`, `usePaths(env, nodeId?)`, `useEdges(env, ...)`, `useGraph(env, centerId, depth)`, `useTags(env)`, `useSearch(env, q)`
  - Mutations: `useCreateNode`, `useUpdateNode`, etc. — invalidate relevant queries on success.

- **Local UI state** (Zustand):
  - `env: 'preprod' | 'prod'`
  - `query: string`
  - `tagFilter: string | null`
  - `selectedNodeId / selectedPathId / selectedEdgeId: number | null`
  - `expandedNodes: Set<number>`
  - `centerPathId: number | null`, `graphDepth: number`
  - Dialog open states + draft objects

### 5.7 Auto-layout

React Flow does not include auto-layout. Use **dagre** via `@dagrejs/dagre`:
- Run dagre layout (`rankdir: 'LR'`) whenever the visible node set or expansion state changes
- Cache positions in client state; user-dragged positions override dagre (per session, not persisted in v1)
- Rerun layout on `Re-layout` toolbar button

---

## 6. Backend architecture

```
loom-backend/
├── src/main/java/com/acme/loom/
│   ├── LoomApplication.java
│   ├── api/                        // @RestController classes
│   │   ├── NodeController.java
│   │   ├── PathController.java
│   │   ├── EdgeController.java
│   │   ├── SearchController.java
│   │   ├── GraphController.java
│   │   └── TagController.java
│   ├── domain/                     // JPA entities
│   │   ├── Node.java
│   │   ├── Path.java
│   │   ├── Edge.java
│   │   └── NodeType.java           // enum, but stored as string (for extensibility)
│   ├── repo/                       // Spring Data interfaces
│   │   ├── NodeRepository.java
│   │   ├── PathRepository.java
│   │   └── EdgeRepository.java
│   ├── service/
│   │   ├── GraphService.java       // BFS with gateway transparency
│   │   ├── SearchService.java      // trigram fuzzy search
│   │   └── ValidationService.java  // env-consistency checks on edges
│   └── dto/                        // request/response DTOs
└── src/main/resources/
    ├── application.yml
    └── db/migration/
        └── V1__init.sql            // the DDL above
```

### Key services

**GraphService.getGraph(env, centerPathId, depth)** — implements the BFS in §4.5. Returns DTO with `nodes`, `paths`, `edges` arrays (de-duplicated).

**SearchService.search(env, q)** — Postgres trigram query:
```sql
SELECT 'node' AS type, n.id AS node_id, ... , similarity(n.name, :q) AS score
FROM node n
WHERE n.name % :q
UNION ALL
SELECT 'path' AS type, p.node_id, ... , similarity(p.path, :q) AS score
FROM path p
WHERE p.environment = :env AND p.path % :q
ORDER BY score DESC
LIMIT 20;
```

**ValidationService** — on edge create/update, verify `from_path.environment == to_path.environment == edge.environment`.

---

## 7. Mock data for development

Seed migration `V2__seed.sql` (optional, for local dev only — gated by Spring profile `dev`):

```
Nodes:
  order-service           type=api      color=blue
  internal-gw             type=gateway  color=slate
  payment-service         type=api      color=green
  stripe-api              type=api      color=purple   (external — just a regular api node)
  inventory-service       type=api      color=amber
  notification-service    type=api      color=teal

Prod paths + edges encoding the checkout flow:
  order-service POST /v1/orders
    → internal-gw POST /gw/pay              [tags: checkout-flow]
      → payment-service POST /v1/charge     [tags: checkout-flow]
        → stripe-api POST /v1/charges       [tags: checkout-flow]
    → internal-gw POST /gw/inventory/reserve [tags: checkout-flow]
      → inventory-service POST /inv/reserve  [tags: checkout-flow]
    → notification-service POST /v1/notify   [tags: checkout-flow, order-confirmation]

  order-service POST /v1/orders/{id}/cancel
    → payment-service POST /v1/refund       [tags: refund-flow]
      → stripe-api POST /v1/refunds         [tags: refund-flow]
```

---

## 8. Build order

1. **Backend skeleton**: Spring Boot project, Flyway migration with the DDL, JPA entities, basic CRUD controllers for Node/Path/Edge. Smoke test with Postman.
2. **Backend graph + search**: GraphService BFS, SearchService trigram, TagController. Unit tests for BFS gateway transparency.
3. **Frontend skeleton**: Vite + TS + Tailwind + shadcn/ui setup, TopBar layout, environment toggle, React Flow canvas with a hardcoded mock graph.
4. **Frontend ↔ backend**: TanStack Query hooks, replace mock graph with `/api/graph`. Search and tag filter wired up.
5. **Detail drawer + edit dialogs**: Node/Path/Edge create + edit + delete forms.
6. **Polish**: dagre auto-layout, expand/collapse persistence, keyboard shortcuts (`/` to focus search, `Esc` to close drawer).

Each step ships a usable increment.

---

## 9. Open questions

1. **`created_by` / `updated_by` source.** Reserved as columns. Backend writes `NULL` for now. When auth is added, populate from request context. No UI prompts.
2. **`type` extensibility.** `db` and `redis` are anticipated but not in v1. When added, decide whether they're "leaf nodes" (no downstream) or can have paths/connections too. Probably leaf for storage types.
3. **Edge environment consistency.** Enforced at app level. Consider a CHECK constraint via trigger if data integrity matters more later.
4. **User-dragged node positions.** Per-session in v1. Persist to DB in a future iteration if users complain.
5. **Bulk import.** Not v1. Likely a CSV / YAML import endpoint in a future iteration.
