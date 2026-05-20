export type Environment = 'preprod' | 'prod';
export type ColorKey =
  | 'slate' | 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'pink' | 'teal';

export interface Project {
  id: number;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface Node {
  id: number;
  projectId: number;
  name: string;
  type: string;
  color: ColorKey;
  owner: string | null;
  supportContact: string | null;
  gitRepo: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface Path {
  id: number;
  nodeId: number;
  environment: Environment;
  path: string;
  method: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface Edge {
  id: number;
  environment: Environment;
  fromPathId: number;
  toPathId: number;
  configFile: string | null;
  tags: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface NodeDetail {
  node: Node;
  paths: { preprod: Path[]; prod: Path[] };
}

export interface Graph {
  nodes: Node[];
  paths: Path[];
  edges: Edge[];
  center: { pathId: number; nodeId: number } | null;
}

export interface SearchHit {
  type: 'node' | 'path';
  node: { id: number; name: string; type: string; color: ColorKey };
  path: { id: number; path: string; method: string | null } | null;
}
