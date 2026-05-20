import { useEffect, useRef, useState } from 'react';
import { useSearch } from '../api/client';
import { useUI } from '../store/ui';
import { METHOD_BADGE, PALETTE } from '../lib/palette';
import { cn } from '../lib/utils';

export function SearchBox() {
  const projectId = useUI((s) => s.projectId);
  const env = useUI((s) => s.env);
  const query = useUI((s) => s.query);
  const setQuery = useUI((s) => s.setQuery);
  const setCenterPath = useUI((s) => s.setCenterPath);
  const setSelectedNodeId = useUI((s) => s.setSelectedNodeId);
  const toggleExpand = useUI((s) => s.toggleExpand);
  const expanded = useUI((s) => s.expandedNodes);

  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { data: hits } = useSearch(projectId, env, query);

  return (
    <div className="flex-1 max-w-md ml-2 relative">
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
      </svg>
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search by API name or path…  ( / )"
        className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 placeholder:text-slate-400"
      />
      {open && query && hits && hits.length > 0 && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-20 overflow-hidden max-h-80 overflow-y-auto scroll-thin">
          {hits.map((hit, i) => {
            const c = PALETTE[hit.node.color] ?? PALETTE.slate;
            return (
              <button
                key={`${hit.type}-${hit.node.id}-${hit.path?.id ?? 'n'}-${i}`}
                onClick={() => {
                  setSelectedNodeId(hit.node.id);
                  if (hit.path) {
                    setCenterPath(hit.path.id);
                    if (!expanded.has(hit.node.id)) toggleExpand(hit.node.id);
                  }
                  setOpen(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-slate-50 flex items-center gap-2 text-sm border-b border-slate-100 last:border-b-0"
              >
                <span className={cn('inline-block w-2 h-2 rounded-full', c.dot)} />
                <span className={cn('font-medium', c.text)}>{hit.node.name}</span>
                {hit.path && (
                  <>
                    <span className="text-slate-300">·</span>
                    {hit.path.method && (
                      <span
                        className={cn(
                          'text-[9px] font-bold px-1.5 py-0.5 rounded',
                          METHOD_BADGE[hit.path.method] ?? 'bg-slate-100 text-slate-700',
                        )}
                      >
                        {hit.path.method}
                      </span>
                    )}
                    <span className="font-mono text-[12px] text-slate-600 truncate">
                      {hit.path.path}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
