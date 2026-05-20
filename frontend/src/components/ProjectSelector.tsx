import { useEffect, useState } from 'react';
import { useProjects } from '../api/client';
import { useUI } from '../store/ui';
import { cn } from '../lib/utils';

export function ProjectSelector() {
  const { data: projects } = useProjects();
  const projectId = useUI((s) => s.projectId);
  const setProjectId = useUI((s) => s.setProjectId);
  const openDialog = useUI((s) => s.openDialog);
  const [open, setOpen] = useState(false);

  // Auto-pick first project on initial load.
  useEffect(() => {
    if (projectId == null && projects && projects.length > 0) {
      setProjectId(projects[0].id);
    }
  }, [projectId, projects, setProjectId]);

  const current = projects?.find((p) => p.id === projectId);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-slate-500"
        >
          <path d="M3 7h6l2 2h10v11H3z" />
        </svg>
        <span className="font-medium text-slate-800 max-w-[160px] truncate">
          {current ? current.name : projects?.length ? 'Select project' : 'No projects'}
        </span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-20 overflow-hidden">
            <div className="max-h-72 overflow-y-auto scroll-thin">
              {(projects ?? []).length === 0 && (
                <div className="px-3 py-2 text-sm text-slate-400 italic">No projects yet.</div>
              )}
              {(projects ?? []).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setProjectId(p.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full text-left px-3 py-2 text-sm flex items-center justify-between hover:bg-slate-50',
                    p.id === projectId && 'bg-slate-50',
                  )}
                >
                  <span className="font-medium text-slate-800 truncate">{p.name}</span>
                  {p.id === projectId && (
                    <span className="text-[10px] text-emerald-600 font-medium">active</span>
                  )}
                </button>
              ))}
            </div>
            <div className="border-t border-slate-100 p-1.5">
              <button
                onClick={() => {
                  setOpen(false);
                  openDialog({ kind: 'project-create' });
                }}
                className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-slate-50 text-slate-700 flex items-center gap-2"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                New project
              </button>
              {current && (
                <button
                  onClick={() => {
                    setOpen(false);
                    openDialog({ kind: 'project-edit', projectId: current.id });
                  }}
                  className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-slate-50 text-slate-700 flex items-center gap-2"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 20h9M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4z" />
                  </svg>
                  Manage "{current.name}"
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
