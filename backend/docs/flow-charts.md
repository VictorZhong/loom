# Flow Charts

## BFS with gateway transparency

The core algorithm in `GraphService.bfs`. The trick: gateway hops do not consume the depth budget.

```mermaid
flowchart TD
  S[Start: enqueue centerPath with depth=N] --> POP{Queue empty?}
  POP -- yes --> END[Done]
  POP -- no --> DEQ[Dequeue path, remaining]
  DEQ --> DZ{remaining ≤ 0?}
  DZ -- yes --> POP
  DZ -- no --> EDGES[Fetch edges in this direction]
  EDGES --> ITER{More edges?}
  ITER -- no --> POP
  ITER -- yes --> ADDE[Collect edge id]
  ADDE --> NEXT[next = other end of edge]
  NEXT --> SEEN{Already visited?}
  SEEN -- yes --> ITER
  SEEN -- no --> MARK[Mark visited]
  MARK --> TYPE{next node is gateway?}
  TYPE -- yes --> ENQ_PASS[Enqueue next with remaining unchanged]
  TYPE -- no --> ENQ_DEC[Enqueue next with remaining - 1]
  ENQ_PASS --> ITER
  ENQ_DEC --> ITER
```

Run this in both directions (downstream and upstream) from the center path. Collect the union of visited paths, derive their nodes, and the union of collected edges. That bundle is what gets returned to the UI.

## Edge create validation

```mermaid
flowchart TD
  IN[POST /api/edges with body] --> JSR{from_path & to_path exist?}
  JSR -- no --> E1[400 'path not found']
  JSR -- yes --> ENV{from.env == to.env == body.env?}
  ENV -- no --> E2[400 'environment mismatch']
  ENV -- yes --> LOOP{from_path_id == to_path_id?}
  LOOP -- yes --> E3[400 'self-loop not allowed']
  LOOP -- no --> SAVE[INSERT INTO loom_edge]
  SAVE --> UNQ{Unique violation?}
  UNQ -- yes --> E4[409 'already exists']
  UNQ -- no --> OK[201 EdgeDto]
```

## Search ranking

```mermaid
flowchart LR
  Q[query string q] --> QN[similarity n.name, q]
  Q --> QP[similarity p.path, q]
  QN --> NM[Top 20 nodes by score]
  QP --> PM[Top 20 paths by score]
  NM --> MERGE[Concatenate]
  PM --> MERGE
  MERGE --> OUT[SearchHit list]
```

Both halves of the search use pg_trgm `similarity()`. Each side is limited to 20; the UI shows the merged list. We rely on `ILIKE %q%` as a coarse filter so the GIN trigram index actually gets used before the per-row similarity is computed.

## Cascading deletes

```mermaid
flowchart TD
  DEL_P[DELETE /api/projects/:id] --> CP[(loom_project row removed)]
  CP -->|FK ON DELETE CASCADE| CN[(all loom_node in project)]
  CN -->|FK CASCADE| CP2[(all loom_path under those nodes)]
  CP2 -->|FK CASCADE on from/to| CE[(all loom_edge touching those paths)]

  DEL_N[DELETE /api/nodes/:id] --> CN
  DEL_PA[DELETE /api/paths/:id] --> CP2
  DEL_E[DELETE /api/edges/:id] --> CE
```

Deleting a project nukes everything underneath it. The UI confirms via `window.confirm` before sending the DELETE.
