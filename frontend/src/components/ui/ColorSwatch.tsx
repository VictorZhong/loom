import type { ColorKey } from '../../types';
import { COLOR_KEYS, PALETTE } from '../../lib/palette';
import { cn } from '../../lib/utils';

interface Props {
  value: ColorKey;
  onChange: (c: ColorKey) => void;
}

export function ColorSwatch({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {COLOR_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          className={cn(
            'w-7 h-7 rounded-full border-2 transition',
            PALETTE[k].dot,
            value === k ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-white',
          )}
          aria-label={k}
          title={k}
        />
      ))}
    </div>
  );
}
