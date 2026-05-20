import { create } from 'zustand';
import type { Environment } from '../types';

type DialogState =
  | { kind: 'none' }
  | { kind: 'project-create' }
  | { kind: 'project-edit'; projectId: number }
  | { kind: 'node-create' }
  | { kind: 'node-edit'; nodeId: number }
  | { kind: 'path-create'; nodeId?: number }
  | { kind: 'path-edit'; pathId: number }
  | { kind: 'edge-create' }
  | { kind: 'edge-edit'; edgeId: number };

interface UIState {
  projectId: number | null;
  setProjectId: (id: number | null) => void;

  env: Environment;
  setEnv: (e: Environment) => void;

  query: string;
  setQuery: (q: string) => void;

  tagFilter: string | null;
  setTagFilter: (t: string | null) => void;

  selectedNodeId: number | null;
  selectedPathId: number | null;
  centerPathId: number | null;
  graphDepth: number;
  setSelectedNodeId: (id: number | null) => void;
  setCenterPath: (pathId: number | null) => void;
  setGraphDepth: (d: number) => void;

  expandedNodes: Set<number>;
  toggleExpand: (nodeId: number) => void;
  expandAll: (nodeIds: number[]) => void;
  collapseAll: () => void;

  dialog: DialogState;
  openDialog: (d: DialogState) => void;
  closeDialog: () => void;
}

export const useUI = create<UIState>((set) => ({
  projectId: null,
  setProjectId: (projectId) =>
    set({
      projectId,
      env: 'prod',
      query: '',
      tagFilter: null,
      selectedNodeId: null,
      selectedPathId: null,
      centerPathId: null,
      expandedNodes: new Set(),
    }),

  env: 'prod',
  setEnv: (env) => set({ env, selectedNodeId: null, selectedPathId: null, centerPathId: null }),

  query: '',
  setQuery: (query) => set({ query }),

  tagFilter: null,
  setTagFilter: (tagFilter) => set({ tagFilter }),

  selectedNodeId: null,
  selectedPathId: null,
  centerPathId: null,
  graphDepth: 2,
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setCenterPath: (centerPathId) => set({ centerPathId }),
  setGraphDepth: (graphDepth) => set({ graphDepth }),

  expandedNodes: new Set(),
  toggleExpand: (nodeId) =>
    set((s) => {
      const next = new Set(s.expandedNodes);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return { expandedNodes: next };
    }),
  expandAll: (nodeIds) => set({ expandedNodes: new Set(nodeIds) }),
  collapseAll: () => set({ expandedNodes: new Set() }),

  dialog: { kind: 'none' },
  openDialog: (dialog) => set({ dialog }),
  closeDialog: () => set({ dialog: { kind: 'none' } }),
}));
