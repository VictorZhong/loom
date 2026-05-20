import type { Environment } from '../types';
import { cn } from '../lib/utils';

interface Props {
  env: Environment;
  onChange: (env: Environment) => void;
}

export function EnvironmentToggle({ env, onChange }: Props) {
  const opt = (value: Environment, label: string) => (
    <button
      onClick={() => onChange(value)}
      className={cn(
        'px-3 py-1 text-xs font-medium rounded-full transition',
        env === value
          ? 'bg-slate-900 text-white shadow-sm'
          : 'text-slate-600 hover:text-slate-900',
      )}
    >
      {label}
    </button>
  );
  return (
    <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100">
      {opt('preprod', 'Pre-Prod')}
      {opt('prod', 'Prod')}
    </div>
  );
}
