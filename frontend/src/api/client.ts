import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import type {
  Edge,
  Environment,
  Graph,
  Node,
  NodeDetail,
  Path,
  Project,
  SearchHit,
} from '../types';

const BASE = '/api';

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// --------------------------- Projects ---------------------------

export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: () => http<Project[]>('/projects'),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; description?: string | null }) =>
      http<Project>('/projects', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<Project> }) =>
      http<Project>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => http<void>(`/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

// --------------------------- Nodes ---------------------------

export function useNodes(projectId: number | null, q?: string, type?: string) {
  return useQuery({
    queryKey: ['nodes', projectId, q ?? null, type ?? null],
    queryFn: () => {
      const params = new URLSearchParams({ projectId: String(projectId) });
      if (q) params.set('q', q);
      if (type) params.set('type', type);
      return http<Node[]>(`/nodes?${params.toString()}`);
    },
    enabled: projectId != null,
  });
}

export function useNode(id: number | null, opts?: Partial<UseQueryOptions<NodeDetail>>) {
  return useQuery({
    queryKey: ['node', id],
    queryFn: () => http<NodeDetail>(`/nodes/${id}`),
    enabled: id != null,
    ...opts,
  });
}

export function useCreateNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Node>) =>
      http<Node>('/nodes', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nodes'] }),
  });
}

export function useUpdateNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<Node> }) =>
      http<Node>(`/nodes/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['nodes'] });
      qc.invalidateQueries({ queryKey: ['node', vars.id] });
    },
  });
}

export function useDeleteNode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => http<void>(`/nodes/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nodes'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
    },
  });
}

// --------------------------- Paths ---------------------------

export function usePaths(projectId: number | null, env: Environment, nodeId?: number, q?: string) {
  return useQuery({
    queryKey: ['paths', projectId, env, nodeId ?? null, q ?? null],
    queryFn: () => {
      const params = new URLSearchParams({ projectId: String(projectId), env });
      if (nodeId) params.set('nodeId', String(nodeId));
      if (q) params.set('q', q);
      return http<Path[]>(`/paths?${params.toString()}`);
    },
    enabled: projectId != null,
  });
}

export function useCreatePath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Path>) =>
      http<Path>('/paths', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['paths'] });
      qc.invalidateQueries({ queryKey: ['node'] });
    },
  });
}

export function useUpdatePath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<Path> }) =>
      http<Path>(`/paths/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['paths'] });
      qc.invalidateQueries({ queryKey: ['node'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
    },
  });
}

export function useDeletePath() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => http<void>(`/paths/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['paths'] });
      qc.invalidateQueries({ queryKey: ['node'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
    },
  });
}

// --------------------------- Edges ---------------------------

export function useEdges(env: Environment, opts?: { fromPathId?: number; toPathId?: number; tag?: string }) {
  return useQuery({
    queryKey: ['edges', env, opts ?? null],
    queryFn: () => {
      const params = new URLSearchParams({ env });
      if (opts?.fromPathId) params.set('fromPathId', String(opts.fromPathId));
      if (opts?.toPathId) params.set('toPathId', String(opts.toPathId));
      if (opts?.tag) params.set('tag', opts.tag);
      return http<Edge[]>(`/edges?${params.toString()}`);
    },
  });
}

export function useCreateEdge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<Edge>) =>
      http<Edge>('/edges', { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['edges'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
      qc.invalidateQueries({ queryKey: ['tags'] });
    },
  });
}

export function useUpdateEdge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<Edge> }) =>
      http<Edge>(`/edges/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['edges'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
      qc.invalidateQueries({ queryKey: ['tags'] });
    },
  });
}

export function useDeleteEdge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => http<void>(`/edges/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['edges'] });
      qc.invalidateQueries({ queryKey: ['graph'] });
      qc.invalidateQueries({ queryKey: ['tags'] });
    },
  });
}

// --------------------------- Search / Graph / Tags ---------------------------

export function useSearch(projectId: number | null, env: Environment, q: string) {
  return useQuery({
    queryKey: ['search', projectId, env, q],
    queryFn: () =>
      http<SearchHit[]>(
        `/search?projectId=${projectId}&env=${env}&q=${encodeURIComponent(q)}`,
      ),
    enabled: projectId != null && q.trim().length > 0,
  });
}

export function useGraph(env: Environment, centerPathId: number | null, depth = 2) {
  return useQuery({
    queryKey: ['graph', env, centerPathId, depth],
    queryFn: () =>
      http<Graph>(`/graph?env=${env}&centerPathId=${centerPathId}&depth=${depth}`),
    enabled: centerPathId != null,
  });
}

export function useTagGraph(projectId: number | null, env: Environment, tag: string | null) {
  return useQuery({
    queryKey: ['graph-tag', projectId, env, tag],
    queryFn: () =>
      http<Graph>(
        `/graph/tag?projectId=${projectId}&env=${env}&name=${encodeURIComponent(tag!)}`,
      ),
    enabled: projectId != null && !!tag,
  });
}

export function useTags(projectId: number | null, env: Environment) {
  return useQuery({
    queryKey: ['tags', projectId, env],
    queryFn: () => http<string[]>(`/tags?projectId=${projectId}&env=${env}`),
    enabled: projectId != null,
  });
}
