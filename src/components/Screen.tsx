/* Simple-screen kit: every learner screen = (back) · one icon · one short title · 🔊 سنیں · a few big tiles/buttons.
 * Longer text lives behind "مزید" (More) or in the spoken version, never on the first view. */
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SpeakButton } from './SpeakButton';
import { cx } from './ui';

export type Tone = 'green' | 'blue' | 'gold' | 'violet' | 'rose' | 'teal';
export const TONES: Record<Tone, { tile: string; icon: string; on: string }> = {
  green: { tile: 'bg-emerald-50/80 border-emerald-200 text-emerald-950', icon: 'bg-emerald-100 text-emerald-800', on: 'ring-emerald-600' },
  blue: { tile: 'bg-sky-50/80 border-sky-200 text-sky-950', icon: 'bg-sky-100 text-sky-800', on: 'ring-sky-600' },
  gold: { tile: 'bg-amber-50/80 border-amber-200 text-amber-950', icon: 'bg-amber-100 text-amber-800', on: 'ring-amber-600' },
  violet: { tile: 'bg-violet-50/80 border-violet-200 text-violet-950', icon: 'bg-violet-100 text-violet-800', on: 'ring-violet-600' },
  rose: { tile: 'bg-rose-50/80 border-rose-200 text-rose-950', icon: 'bg-rose-100 text-rose-800', on: 'ring-rose-600' },
  teal: { tile: 'bg-teal-50/80 border-teal-200 text-teal-950', icon: 'bg-teal-100 text-teal-800', on: 'ring-teal-600' },
};
export const TONE_CYCLE: Tone[] = ['green', 'blue', 'gold', 'violet', 'teal', 'rose'];

export function BackLink({ to, onClick }: { to?: string; onClick?: () => void }) {
  const nav = useNavigate();
  return (
    <button
      type="button"
      onClick={onClick ?? (() => (to ? nav(to) : nav(-1)))}
      className="no-print -ms-1 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-brand-900 hover:bg-black/5"
    >
      <ChevronRight className="size-5" /> واپس
    </button>
  );
}

export function Screen({
  icon: Icon, title, say, audioKey, back, top, children,
}: {
  icon?: LucideIcon;
  title: ReactNode;
  /** what the 🔊 button reads — can be longer than what is shown */
  say?: string;
  audioKey?: string;
  /** true = browser back, string = route, false/undefined = no back link */
  back?: boolean | string;
  /** extra element above the icon, e.g. a progress bar */
  top?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-4 pb-4">
      {back && <BackLink to={typeof back === 'string' ? back : undefined} />}
      {top}
      <div className="flex flex-col items-center gap-2 text-center">
        {Icon && (
          <span className="grid size-16 place-items-center rounded-2xl bg-brand-100 text-brand-800">
            <Icon className="size-8" strokeWidth={2} />
          </span>
        )}
        <h1 className="text-[1.75rem] leading-[2.2] text-brand-900">{title}</h1>
        {say && <SpeakButton text={say} audioKey={audioKey} pill />}
      </div>
      {children}
    </div>
  );
}

/** Big tinted choice tile: icon (lucide or emoji) + a 1–3 word label. */
export function Tile({
  label, icon: Icon, emoji, tone = 'green', selected, onClick, to, wide, sub,
}: {
  label: ReactNode;
  icon?: LucideIcon;
  emoji?: string;
  tone?: Tone;
  selected?: boolean;
  onClick?: () => void;
  to?: string;
  wide?: boolean;
  sub?: ReactNode;
}) {
  const t = TONES[tone];
  const cls = cx(
    'relative flex min-h-32 flex-col items-center justify-center gap-1 rounded-3xl border-2 p-3 text-center text-lg shadow-sm transition active:scale-[.98]',
    t.tile,
    selected && `ring-4 ${t.on}`,
    wide && 'col-span-2 min-h-24 flex-row gap-4',
  );
  const inner = (
    <>
      <span className={cx('grid size-14 shrink-0 place-items-center rounded-2xl', t.icon)} aria-hidden>
        {Icon ? <Icon className="size-7" /> : <span className="text-3xl leading-none">{emoji}</span>}
      </span>
      <span>
        <span className="block leading-[2]">{label}</span>
        {sub && <span className="block text-sm opacity-75">{sub}</span>}
      </span>
    </>
  );
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={cls}>
      {inner}
    </button>
  );
}

/** Plain white row: icon · (small label) value · chevron. Used for lists and "more" links. */
export function Row({
  icon: Icon, emoji, label, children, to, onClick, end,
}: {
  icon?: LucideIcon;
  emoji?: string;
  label?: ReactNode;
  children: ReactNode;
  to?: string;
  onClick?: () => void;
  end?: ReactNode;
}) {
  const inner = (
    <>
      {(Icon || emoji) && (
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-800" aria-hidden>
          {Icon ? <Icon className="size-6" /> : <span className="text-2xl leading-none">{emoji}</span>}
        </span>
      )}
      <span className="min-w-0 flex-1 text-right">
        {label && <span className="block text-sm leading-[1.9] text-ink/55">{label}</span>}
        <span className="block leading-[2]">{children}</span>
      </span>
      {end ?? ((to || onClick) && <ChevronLeft className="size-5 shrink-0 text-ink/40" />)}
    </>
  );
  const cls = 'flex w-full min-h-16 items-center gap-3 rounded-2xl border border-black/5 bg-white px-3 py-2 shadow-sm';
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

/** "مزید" — hides detail until asked for. */
export function More({ title = 'مزید معلومات', children, open }: { title?: ReactNode; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="print-card group rounded-2xl border border-black/5 bg-white shadow-sm [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 text-brand-900">
        <span>{title}</span>
        <ChevronLeft className="size-5 text-ink/40 transition group-open:-rotate-90" />
      </summary>
      <div className="space-y-3 px-4 pb-4">{children}</div>
    </details>
  );
}
