import { useUI } from '../store/ui';
import { EnvironmentToggle } from './EnvironmentToggle';
import { SearchBox } from './SearchBox';
import { TagFilter } from './TagFilter';
import { ProjectSelector } from './ProjectSelector';
import { LoomLogo } from './LoomLogo';

export function TopBar() {
  const env = useUI((s) => s.env);
  const setEnv = useUI((s) => s.setEnv);
  const projectId = useUI((s) => s.projectId);
  const openDialog = useUI((s) => s.openDialog);
  const hasProject = projectId != null;

  return (
    <div className="h-14 border-b border-slate-200 bg-white px-5 flex items-center gap-4 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-2">
        <LoomLogo />
        <div>
          <div className="text-sm font-semibold text-slate-900 leading-tight">Loom</div>
          <div className="text-[10px] text-slate-500 leading-tight">API call chains</div>
        </div>
      </div>

      <div className="h-6 w-px bg-slate-200" />

      <ProjectSelector />

      <EnvironmentToggle env={env} onChange={setEnv} />
      <SearchBox />
      <TagFilter />

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => openDialog({ kind: 'node-create' })}
          disabled={!hasProject}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Node
        </button>
        <button
          onClick={() => openDialog({ kind: 'path-create' })}
          disabled={!hasProject}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Path
        </button>
        <button
          onClick={() => openDialog({ kind: 'edge-create' })}
          disabled={!hasProject}
          className="text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Edge
        </button>
      </div>

      <div className="h-6 w-px bg-slate-200" />

      <button
        onClick={() => openDialog({ kind: 'project-create' })}
        title="Create a new project (rare)"
        className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center gap-1"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Project
      </button>
    </div>
  );
}
