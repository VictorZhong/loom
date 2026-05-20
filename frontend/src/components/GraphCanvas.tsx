import { useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  type Edge as RFEdge,
  type Node as RFNode,
} from 'reactflow';
import { useGraph, useTagGraph, useSearch } from '../api/client';
import { useUI } from '../store/ui';
import { NodeCard, type NodeCardData } from './NodeCard';
import { FlowingEdge, type FlowingEdgeData } from './FlowingEdge';
import { layoutGraph } from '../lib/layout';
import { PALETTE } from '../lib/palette';
import type { Graph } from '../types';

const NODE_TYPES = { card: NodeCard };
const EDGE_TYPES = { flowing: FlowingEdge };

const EMPTY_GRAPH: Graph = { nodes: [], paths: [], edges: [], center: null };

export function GraphCanvas() {
  const projectId = useUI((s) => s.projectId);
  const env = useUI((s) => s.env);
  const tagFilter = useUI((s) => s.tagFilter);
  const setTagFilter = useUI((s) => s.setTagFilter);
  const centerPathId = useUI((s) => s.centerPathId);
  const graphDepth = useUI((s) => s.graphDepth);
  const selectedNodeId = useUI((s) => s.selectedNodeId);
  const setSelectedNodeId = useUI((s) => s.setSelectedNodeId);
  const expandedNodes = useUI((s) => s.expandedNodes);
  const query = useUI((s) => s.query);

  const graphQuery = useGraph(env, centerPathId, graphDepth);
  const tagQuery = useTagGraph(projectId, env, tagFilter);
  const { data: searchHits } = useSearch(projectId, env, query);

  // Union the centered BFS graph with the tag subgraph when both are active,
  // so clicking a tag on an in-window edge extends the view to its full chain.
  const graph: Graph = useMemo(() => {
    const base = centerPathId != null ? graphQuery.data : null;
    const tagged = tagFilter ? tagQuery.data : null;
    if (!base && !tagged) return EMPTY_GRAPH;
    if (!tagged) return base!;
    if (!base) return tagged;
    const dedup = <T extends { id: number }>(...arrs: T[][]) => {
      const seen = new Map<number, T>();
      for (const arr of arrs) for (const x of arr) if (!seen.has(x.id)) seen.set(x.id, x);
      return Array.from(seen.values());
    };
    return {
      nodes: dedup(base.nodes, tagged.nodes),
      paths: dedup(base.paths, tagged.paths),
      edges: dedup(base.edges, tagged.edges),
      center: base.center,
    };
  }, [graphQuery.data, tagQuery.data, centerPathId, tagFilter]);

  const positions = useMemo(
    () => layoutGraph(graph, expandedNodes),
    [graph, expandedNodes],
  );

  const searchMatch = useMemo(() => {
    if (!searchHits || !query.trim()) return null;
    const nodes = new Set<number>();
    const paths = new Set<number>();
    for (const h of searchHits) {
      nodes.add(h.node.id);
      if (h.path) paths.add(h.path.id);
    }
    return { nodes, paths };
  }, [searchHits, query]);

  // Which nodes participate in the selected tag's flow?
  const tagNodeSet = useMemo(() => {
    if (!tagFilter) return null;
    const s = new Set<number>();
    for (const e of graph.edges) {
      if (!(e.tags ?? []).includes(tagFilter)) continue;
      const from = graph.paths.find((p) => p.id === e.fromPathId)?.nodeId;
      const to = graph.paths.find((p) => p.id === e.toPathId)?.nodeId;
      if (from != null) s.add(from);
      if (to != null) s.add(to);
    }
    return s;
  }, [graph, tagFilter]);

  const toggleTag = (tag: string) => setTagFilter(tagFilter === tag ? null : tag);

  const rfNodes: RFNode<NodeCardData>[] = useMemo(() => {
    return graph.nodes.map((n) => {
      const pos = positions.find((p) => p.id === n.id);
      const nodePaths = graph.paths.filter((p) => p.nodeId === n.id);
      const searchDim = !!searchMatch && !searchMatch.nodes.has(n.id);
      const tagDim = tagNodeSet ? !tagNodeSet.has(n.id) : false;
      const highlightPathId =
        searchMatch && nodePaths.find((p) => searchMatch.paths.has(p.id))?.id || null;
      return {
        id: String(n.id),
        type: 'card',
        position: { x: pos?.x ?? 0, y: pos?.y ?? 0 },
        data: {
          node: n,
          paths: nodePaths,
          highlightPathId,
          dim: searchDim || tagDim,
        },
        selected: selectedNodeId === n.id,
      };
    });
  }, [graph, positions, selectedNodeId, searchMatch, tagNodeSet]);

  const rfEdges: RFEdge<FlowingEdgeData>[] = useMemo(() => {
    type Agg = {
      from: number;
      to: number;
      tags: Set<string>;
      matchesActiveTag: boolean;
    };
    const agg = new Map<string, Agg>();
    for (const e of graph.edges) {
      const fromNode = graph.paths.find((p) => p.id === e.fromPathId)?.nodeId;
      const toNode = graph.paths.find((p) => p.id === e.toPathId)?.nodeId;
      if (fromNode == null || toNode == null) continue;
      const key = `${fromNode}->${toNode}`;
      if (!agg.has(key)) {
        agg.set(key, { from: fromNode, to: toNode, tags: new Set(), matchesActiveTag: false });
      }
      const a = agg.get(key)!;
      for (const t of e.tags ?? []) a.tags.add(t);
      if (tagFilter && (e.tags ?? []).includes(tagFilter)) {
        a.matchesActiveTag = true;
      }
    }

    return Array.from(agg.entries()).map(([key, a]) => {
      const searchDim =
        !!searchMatch &&
        !searchMatch.nodes.has(a.from) &&
        !searchMatch.nodes.has(a.to);
      const tagDim = !!tagFilter && !a.matchesActiveTag;
      const dim = searchDim || tagDim;
      return {
        id: key,
        source: String(a.from),
        target: String(a.to),
        type: 'flowing',
        data: {
          dim,
          tags: Array.from(a.tags),
          activeTag: tagFilter,
          onTagClick: toggleTag,
        },
        style: {
          stroke: dim ? '#cbd5e1' : '#64748b',
          strokeWidth: dim ? 1.2 : 1.8,
          opacity: dim ? 0.35 : 1,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: dim ? '#cbd5e1' : '#64748b',
        },
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, searchMatch, tagFilter]);

  if (projectId == null) {
    return <EmptyState kind="no-project" />;
  }

  return (
    <div className="absolute inset-0">
      {rfNodes.length === 0 ? (
        <EmptyState
          kind={
            tagFilter && centerPathId == null
              ? 'no-tag-matches'
              : centerPathId == null
                ? 'no-center'
                : 'no-graph'
          }
        />
      ) : (
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodeClick={(_, n) => setSelectedNodeId(Number(n.id))}
          onPaneClick={() => setSelectedNodeId(null)}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          proOptions={{ hideAttribution: true }}
        >
          <Background gap={24} color="#e2e8f0" />
          <MiniMap
            pannable
            zoomable
            maskColor="rgba(241,245,249,0.6)"
            nodeColor={(rn) => {
              const n = graph.nodes.find((x) => String(x.id) === rn.id);
              return n ? PALETTE[n.color].hex : '#94a3b8';
            }}
          />
          <Controls showInteractive={false} />
        </ReactFlow>
      )}
    </div>
  );
}

type EmptyKind = 'no-project' | 'no-center' | 'no-tag-matches' | 'no-graph';

function EmptyState({ kind }: { kind: EmptyKind }) {
  const messages: Record<EmptyKind, { title: string; body: string }> = {
    'no-project': {
      title: 'No project selected',
      body: 'Pick a project from the dropdown next to the logo, or create one from the "+ Project" button on the top right.',
    },
    'no-center': {
      title: 'No graph to show',
      body: 'Search for an API name or path above and pick a result to focus on, or filter by a tag to view a flow.',
    },
    'no-tag-matches': {
      title: 'No edges with this tag',
      body: 'Nothing in this project + environment carries the selected tag. Clear the filter or pick a different tag.',
    },
    'no-graph': {
      title: 'Empty result',
      body: 'The current view has no nodes to render.',
    },
  };
  const { title, body } = messages[kind];
  return (
    <div className="absolute inset-0 flex items-center justify-center text-center px-8 pointer-events-none">
      <div className="max-w-md">
        <div className="text-slate-700 font-medium mb-1">{title}</div>
        <div className="text-sm text-slate-500">{body}</div>
      </div>
    </div>
  );
}
