import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import type { Node, Path } from '../types';
import { METHOD_BADGE, PALETTE } from '../lib/palette';
import { cn } from '../lib/utils';
import { useUI } from '../store/ui';

export interface NodeCardData {
  node: Node;
  paths: Path[];
  highlightPathId: number | null;
  dim: boolean;
}

function NodeCardInner({ data, selected }: NodeProps<NodeCardData>) {
  const { node, paths, highlightPathId, dim } = data;
  const c = PALETTE[node.color] ?? PALETTE.slate;
  const expanded = useUI((s) => s.expandedNodes.has(node.id));
  const toggleExpand = useUI((s) => s.toggleExpand);

  return (
    <div
      className={cn(
        'rounded-2xl border-2 bg-white shadow-sm transition-shadow hover:shadow-lg',
        c.border,
        selected && 'ring-2 ring-offset-2 ring-slate-900/40',
        dim && 'opacity-30',
      )}
      style={{ width: 260 }}
    >
      <Handle type="target" position={Position.Left} style={{ background: 'transparent' }} />
      <Handle type="source" position={Position.Right} style={{ background: 'transparent' }} />
      <div className={cn('px-3 pt-2.5 pb-2 rounded-t-2xl', c.headerBg)}>
        <div className="flex items-center gap-2">
          <span className={cn('inline-block w-2 h-2 rounded-full', c.dot)} />
          <span className={cn('font-semibold text-sm', c.text)}>{node.name}</span>
        </div>
        {node.owner && (
          <div className="text-[11px] text-slate-500 mt-0.5">{node.owner}</div>
        )}
      </div>
      <div className="px-2 pb-2 pt-1.5">
        {expanded ? (
          <>
            <div className="space-y-1">
              {paths.length === 0 && (
                <div className="text-[11px] text-slate-400 italic px-2 py-1">no paths</div>
              )}
              {paths.map((p) => (
                <div
                  key={p.id}
                  className={cn(
                    'flex items-center gap-2 text-[12px] px-2 py-1 rounded',
                    highlightPathId === p.id
                      ? 'bg-slate-900/5 ring-1 ring-slate-900/10'
                      : 'hover:bg-slate-900/5',
                  )}
                >
                  {p.method && (
                    <span
                      className={cn(
                        'text-[9px] font-bold px-1.5 py-0.5 rounded',
                        METHOD_BADGE[p.method] ?? 'bg-slate-100 text-slate-700',
                      )}
                    >
                      {p.method}
                    </span>
                  )}
                  <span className="font-mono text-slate-700 truncate">{p.path}</span>
                </div>
              ))}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(node.id);
              }}
              className="mt-1 w-full text-[10px] text-slate-400 hover:text-slate-600 px-2 py-0.5 text-right"
            >
              collapse ▴
            </button>
          </>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleExpand(node.id);
            }}
            className="w-full text-[11px] text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded px-2 py-1 text-left flex items-center justify-between"
          >
            <span>
              {paths.length} path{paths.length === 1 ? '' : 's'}
            </span>
            <span className="text-slate-400">expand ▾</span>
          </button>
        )}
      </div>
    </div>
  );
}

export const NodeCard = memo(NodeCardInner);
