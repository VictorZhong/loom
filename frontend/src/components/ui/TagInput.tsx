import { useState } from 'react';
import { inputCls } from './Dialog';

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
}

export function TagInput({ value, onChange, suggestions = [] }: Props) {
  const [draft, setDraft] = useState('');
  const add = (t: string) => {
    const v = t.trim();
    if (!v || value.includes(v)) return;
    onChange([...value, v]);
    setDraft('');
  };
  const remove = (t: string) => onChange(value.filter((x) => x !== t));

  const available = suggestions.filter((s) => !value.includes(s) && (!draft || s.toLowerCase().includes(draft.toLowerCase())));

  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-1">
        {value.map((t) => (
          <span
            key={t}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700"
          >
            {t}
            <button onClick={() => remove(t)} className="text-slate-400 hover:text-slate-700 text-[10px]">
              ×
            </button>
          </span>
        ))}
      </div>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(draft);
          }
        }}
        onBlur={() => draft && add(draft)}
        placeholder="add a tag and press Enter"
        className={inputCls}
        list="loom-tag-suggestions"
      />
      {available.length > 0 && (
        <datalist id="loom-tag-suggestions">
          {available.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </div>
  );
}
