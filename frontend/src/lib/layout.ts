import dagre from '@dagrejs/dagre';
import type { Graph } from '../types';

export interface PositionedNode {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function layoutGraph(graph: Graph, expanded: Set<number>): PositionedNode[] {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 120, marginx: 40, marginy: 40 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const n of graph.nodes) {
    const pathCount = graph.paths.filter((p) => p.nodeId === n.id).length;
    const expandedSize = expanded.has(n.id);
    const height = expandedSize ? 70 + Math.max(pathCount, 1) * 30 : 80;
    g.setNode(String(n.id), { width: 260, height });
  }

  // Aggregate edges to node-level for layout purposes
  const seen = new Set<string>();
  for (const e of graph.edges) {
    const from = graph.paths.find((p) => p.id === e.fromPathId)?.nodeId;
    const to = graph.paths.find((p) => p.id === e.toPathId)?.nodeId;
    if (from == null || to == null) continue;
    const key = `${from}->${to}`;
    if (seen.has(key)) continue;
    seen.add(key);
    g.setEdge(String(from), String(to));
  }

  dagre.layout(g);

  return graph.nodes.map((n) => {
    const v = g.node(String(n.id));
    return {
      id: n.id,
      x: v.x - v.width / 2,
      y: v.y - v.height / 2,
      width: v.width,
      height: v.height,
    };
  });
}
