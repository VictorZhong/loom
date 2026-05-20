import { useEdges, useNode } from '../api/client';
import { useUI } from '../store/ui';
import { METHOD_BADGE, PALETTE } from '../lib/palette';
import { cn } from '../lib/utils';
import type { Edge, Path } from '../types';

export function DetailDrawer() {
  const env = useUI((s) => s.env);
  const selectedNodeId = useUI((s) => s.selectedNodeId);
  const setSelectedNodeId = useUI((s) => s.setSelectedNodeId);
  const openDialog = useUI((s) => s.openDialog);

  const { data: detail } = useNode(selectedNodeId);

  // Edges where any of the node's paths is the from-side or to-side
  const paths = detail
    ? (env === 'prod' ? detail.paths.prod : detail.paths.preprod)
    : [];
  const pathIds = paths.map((p) => p.id);
  const { data: allFromEdges } = useEdges(env);
  const incoming = (allFromEdges ?? []).filter((e) => pathIds.includes(e.toPathId));
  const outgoing = (allFromEdges ?? []).filter((e) => pathIds.includes(e.fromPathId));

  if (selectedNodeId == null || !detail) return null;
  const node = detail.node;
  const c = PALETTE[node.color] ?? PALETTE.slate;

  return (
    <div className="absolute top-3 right-3 bottom-3 w-[380px] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden">
      <div className={cn('px-4 pt-3 pb-3 border-b border-slate-200', c.headerBg)}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className={cn('inline-block w-2.5 h-2.5 rounded-full', c.dot)} />
            <div>
              <div className={cn('font-semibold', c.text)}>{node.name}</div>
              <div className="text-[11px] text-slate-500">
                {node.type} · {node.color}
              </div>
            </div>
          </div>
          <button
            onClick={() => setSelectedNodeId(null)}
            className="text-slate-400 hover:text-slate-700 -mr-1"
            aria-label="close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="overflow-y-auto scroll-thin px-4 py-3 flex-1 space-y-4">
        {node.description && (
          <Section label="Description">
            <div className="text-sm text-slate-700">{node.description}</div>
          </Section>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <Field label="Owner" value={node.owner} />
          <Field label="Support" value={node.supportContact} />
          <div className="col-span-2">
            <Field label="Git Repo" value={node.gitRepo} mono />
          </div>
        </div>

        <Section
          label={`Paths (${paths.length}) · ${env}`}
          action={
            <button
              onClick={() => openDialog({ kind: 'path-create', nodeId: node.id })}
              className="text-[10px] text-slate-600 hover:text-slate-900 normal-case tracking-normal"
            >
              + add
            </button>
          }
        >
          <div className="space-y-1.5">
            {paths.length === 0 && (
              <div className="text-[11px] text-slate-400 italic">no paths in {env}</div>
            )}
            {paths.map((p) => (
              <PathRow key={p.id} path={p} onEdit={() => openDialog({ kind: 'path-edit', pathId: p.id })} />
            ))}
          </div>
        </Section>

        <Section label={`Upstream (${incoming.length})`}>
          <EdgeList edges={incoming} direction="incoming" />
        </Section>

        <Section label={`Downstream (${outgoing.length})`}>
          <EdgeList edges={outgoing} direction="outgoing" />
        </Section>
      </div>

      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center gap-2">
        <button
          onClick={() => openDialog({ kind: 'node-edit', nodeId: node.id })}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
        >
          Edit
        </button>
        <button
          onClick={() => openDialog({ kind: 'path-create', nodeId: node.id })}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
        >
          + Path
        </button>
      </div>
    </div>
  );
}

function Section({
  label,
  action,
  children,
}: {
  label: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium mb-2 flex items-center justify-between">
        <span>{label}</span>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium mb-1">{label}</div>
      <div className={cn('text-slate-800 text-sm', mono && 'font-mono text-[12px] truncate')}>
        {value || <span className="text-slate-400">—</span>}
      </div>
    </div>
  );
}

function PathRow({ path, onEdit }: { path: Path; onEdit: () => void }) {
  return (
    <button
      onClick={onEdit}
      className="w-full text-left rounded-lg border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50"
    >
      <div className="flex items-center gap-2">
        {path.method && (
          <span
            className={cn(
              'text-[9px] font-bold px-1.5 py-0.5 rounded',
              METHOD_BADGE[path.method] ?? 'bg-slate-100 text-slate-700',
            )}
          >
            {path.method}
          </span>
        )}
        <span className="font-mono text-[12px] text-slate-800">{path.path}</span>
      </div>
    </button>
  );
}

function EdgeList({ edges, direction }: { edges: Edge[]; direction: 'incoming' | 'outgoing' }) {
  const setCenterPath = useUI((s) => s.setCenterPath);
  const openDialog = useUI((s) => s.openDialog);
  const tagFilter = useUI((s) => s.tagFilter);
  const setTagFilter = useUI((s) => s.setTagFilter);
  if (edges.length === 0) {
    return <div className="text-[11px] text-slate-400 italic">none</div>;
  }
  return (
    <div className="space-y-1">
      {edges.map((e) => (
        <div key={e.id} className="text-[11px] py-0.5 flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setCenterPath(direction === 'incoming' ? e.fromPathId : e.toPathId)}
            className="font-mono text-slate-600 hover:text-slate-900 hover:underline"
            title="focus this side"
          >
            #{direction === 'incoming' ? e.fromPathId : e.toPathId}
          </button>
          <span className="text-slate-400">→</span>
          <span className="font-mono text-slate-500">#{direction === 'incoming' ? e.toPathId : e.fromPathId}</span>
          {(e.tags ?? []).map((t) => {
            const isActive = tagFilter === t;
            return (
              <button
                key={t}
                onClick={() => setTagFilter(isActive ? null : t)}
                title={isActive ? 'click to clear filter' : `highlight "${t}" flow`}
                className={cn(
                  'text-[9px] px-1.5 py-0.5 rounded border transition',
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 text-slate-600 border-transparent hover:border-slate-300 hover:bg-white',
                )}
              >
                {t}
              </button>
            );
          })}
          <button
            onClick={() => openDialog({ kind: 'edge-edit', edgeId: e.id })}
            className="ml-auto text-slate-400 hover:text-slate-700 text-[10px]"
          >
            edit
          </button>
        </div>
      ))}
    </div>
  );
}
