# Sequence Diagrams

## 1. Focus on a path: search → graph render

The most common interaction: user types in the search box, picks a result, and the canvas re-centers on that path.

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as React UI
  participant SC as SearchController
  participant SS as SearchService
  participant GC as GraphController
  participant GS as GraphService
  participant ER as EdgeRepository
  participant NR as NodeRepository
  participant PR as PathRepository

  U->>UI: types "charge"
  UI->>SC: GET /api/search?projectId=1&env=prod&q=charge
  SC->>SS: search(1, prod, "charge")
  SS->>SS: native query: node ILIKE + similarity()
  SS->>SS: native query: path ILIKE + similarity()
  SS-->>SC: SearchHit[]
  SC-->>UI: 200 [hits]
  U->>UI: clicks hit "payment-service · POST /v1/charge"
  UI->>GC: GET /api/graph?env=prod&centerPathId=42&depth=2
  GC->>GS: getGraph(prod, 42, 2)
  GS->>PR: findById(42)
  loop downstream then upstream
    GS->>ER: findByEnvironmentAndFromPathId/...AndToPathId
    ER-->>GS: edges
    GS->>NR: cache node type for "is gateway?"
    Note over GS: depth-- only if next node is NOT a gateway
  end
  GS->>PR: findAllById(visitedPaths)
  GS->>NR: findAllById(uniqueNodeIds)
  GS->>ER: findAllById(collectedEdges)
  GS-->>GC: GraphDto
  GC-->>UI: 200 {nodes, paths, edges, center}
  UI->>UI: dagre layout → ReactFlow render
```

## 2. Create an edge (with validation)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as React UI
  participant EC as EdgeController
  participant V as ValidationService
  participant PR as PathRepository
  participant ER as EdgeRepository

  U->>UI: fills "+ Edge" dialog, hits Save
  UI->>EC: POST /api/edges { env, fromPathId, toPathId, configFile, tags, notes }
  EC->>V: validateEdgeEnvConsistency(env, from, to)
  V->>PR: findById(from); findById(to)
  PR-->>V: PathEntity x2
  alt env mismatch OR self-loop
    V-->>EC: throw IllegalArgumentException
    EC-->>UI: 400 { error: { code: bad_request, message: ... } }
  else valid
    V-->>EC: ok
    EC->>ER: save(EdgeEntity)
    ER-->>EC: persisted
    EC-->>UI: 201 EdgeDto
    UI->>UI: invalidate ['edges'], ['graph'], ['tags']
  end
```

## 3. Tag-filtered subgraph

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as React UI
  participant GC as GraphController
  participant GS as GraphService
  participant ER as EdgeRepository
  participant PR as PathRepository
  participant NR as NodeRepository

  U->>UI: picks tag "checkout-flow" from dropdown
  UI->>GC: GET /api/graph/tag?projectId=1&env=prod&name=checkout-flow
  GC->>GS: getTagGraph(1, prod, "checkout-flow")
  GS->>ER: findByTag(1, prod, "checkout-flow")
  Note over ER: jsonb @> '["checkout-flow"]' with GIN index<br/>joined to loom_node for project scope
  ER-->>GS: edges
  GS->>PR: findAllById(allFromPathId ∪ allToPathId)
  GS->>NR: findAllById(uniqueNodeIds)
  GS-->>GC: GraphDto (center = null)
  GC-->>UI: 200 subgraph
  UI->>UI: render with flowing-dot animation on edges
```

## 4. Project switch

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as React UI
  participant PC as ProjectController

  U->>UI: opens ProjectSelector dropdown
  UI->>PC: GET /api/projects
  PC-->>UI: Project[]
  U->>UI: picks "warehouse-platform"
  UI->>UI: store.setProjectId(7)<br/>resets env=prod, query='', tag=null,<br/>centerPath=null, expanded={}, selection=null
  UI->>UI: react-query refetches everything keyed by projectId
  Note over UI: All hooks gated on projectId != null<br/>so nothing fires until a project is selected
```
