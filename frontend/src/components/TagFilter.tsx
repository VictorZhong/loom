import { useTags } from '../api/client';
import { useUI } from '../store/ui';

export function TagFilter() {
  const projectId = useUI((s) => s.projectId);
  const env = useUI((s) => s.env);
  const tagFilter = useUI((s) => s.tagFilter);
  const setTagFilter = useUI((s) => s.setTagFilter);
  const { data: tags } = useTags(projectId, env);

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs text-slate-500">Tag</label>
      <select
        value={tagFilter ?? ''}
        onChange={(e) => setTagFilter(e.target.value || null)}
        className="text-sm bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
      >
        <option value="">(all)</option>
        {(tags ?? []).map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
    </div>
  );
}
