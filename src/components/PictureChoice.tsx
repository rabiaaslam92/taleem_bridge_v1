import { Check } from 'lucide-react';
import type { Option } from '../lib/rules/options';
import { TONE_CYCLE, TONES } from './Screen';
import { cx } from './ui';

/** Large tinted picture tiles with a 1–3 word label — the main input for low-literacy learners.
 * The full label is kept for screen readers and the summary. */
export function PictureChoice<T extends string>({
  options, value, onChange, multi, cols = 2,
}: {
  options: Option<T>[];
  value: T | T[] | undefined;
  onChange: (v: T | T[]) => void;
  multi?: boolean;
  cols?: 2 | 3;
}) {
  const selected = (v: T) => (multi ? ((value as T[] | undefined) ?? []).includes(v) : value === v);
  const toggle = (v: T) => {
    if (!multi) return onChange(v);
    const cur = (value as T[] | undefined) ?? [];
    if (v === ('none' as T)) return onChange(cur.includes(v) ? [] : [v]);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur.filter((x) => x !== ('none' as T)), v];
    onChange(next);
  };
  return (
    <div className={cx('grid gap-3', cols === 3 ? 'grid-cols-3' : 'grid-cols-2')} role={multi ? 'group' : 'radiogroup'}>
      {options.map((o, i) => {
        const on = selected(o.value);
        const t = TONES[TONE_CYCLE[i % TONE_CYCLE.length]];
        return (
          <button
            key={o.value}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={on}
            aria-label={o.ur}
            onClick={() => toggle(o.value)}
            className={cx(
              'relative flex flex-col items-center justify-center gap-1 rounded-3xl border-2 p-2 text-center shadow-sm transition active:scale-[.98]',
              cols === 3 ? 'min-h-28' : 'min-h-32',
              t.tile,
              on && `ring-4 ${t.on}`,
            )}
          >
            {on && (
              <span className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-brand-700 text-white">
                <Check className="size-4" />
              </span>
            )}
            <span className={cx('grid place-items-center rounded-2xl', cols === 3 ? 'size-12' : 'size-14', t.icon)} aria-hidden>
              <span className="text-3xl leading-none">{o.emoji}</span>
            </span>
            <span className="text-lg leading-[2]">{o.s ?? o.ur}</span>
          </button>
        );
      })}
    </div>
  );
}
