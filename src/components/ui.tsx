import { Loader2, X } from 'lucide-react';
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useToasts } from '../lib/toast';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type Variant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'warm';
const variants: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-[0_4px_0_#0e3f4c40]',
  secondary: 'bg-white text-brand-900 border-2 border-brand-200 hover:bg-brand-50',
  ghost: 'bg-transparent text-brand-800 hover:bg-brand-50',
  soft: 'bg-brand-50 text-brand-900 hover:bg-brand-100',
  danger: 'bg-rose-700 text-white hover:bg-rose-800',
  warm: 'bg-sun text-ink hover:bg-amber-300',
};

export function Button({
  variant = 'primary', size = 'lg', icon, loading, className, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode; loading?: boolean }) {
  const sz = size === 'lg' ? 'min-h-14 px-5 text-lg' : size === 'md' ? 'min-h-12 px-4' : 'min-h-11 px-3 text-sm';
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx('inline-flex items-center justify-center gap-2 rounded-2xl transition active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed', sz, variants[variant], className)}
    >
      {loading ? <Loader2 className="size-5 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function LinkButton({ to, variant = 'primary', icon, children, className }: { to: string; variant?: Variant; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cx('inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-lg transition active:scale-[.98]', variants[variant], className)}>
      {icon}
      {children}
    </Link>
  );
}

export function Card({ children, className, tone = 'white' }: { children: ReactNode; className?: string; tone?: 'white' | 'brand' | 'sun' | 'sand' | 'rose' }) {
  const t = { white: 'bg-white', brand: 'bg-brand-50 border-brand-200', sun: 'bg-amber-50 border-amber-200', sand: 'bg-sand', rose: 'bg-rose-50 border-rose-200' }[tone];
  return <div className={cx('print-card rounded-3xl border border-black/5 p-4 shadow-sm', t, className)}>{children}</div>;
}

export function PageTitle({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div>
        <h1 className="text-2xl leading-[2.2] text-brand-900">{children}</h1>
        {sub && <p className="mt-1 text-base text-ink/70">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'warn' | 'grey' | 'ok' | 'rose' }) {
  const t = { brand: 'bg-brand-100 text-brand-900', warn: 'bg-amber-100 text-amber-900', grey: 'bg-gray-100 text-gray-700', ok: 'bg-emerald-100 text-emerald-900', rose: 'bg-rose-100 text-rose-900' }[tone];
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-3 text-sm leading-8', t)}>{children}</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-6 text-brand-800" role="status">
      <Loader2 className="size-6 animate-spin" />
      {label && <span>{label}</span>}
    </div>
  );
}

export function Empty({ emoji = '🌿', children }: { emoji?: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-brand-200 p-6 text-center text-ink/70">
      <div className="text-4xl">{emoji}</div>
      {children}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  // the page behind must not scroll while a popup is open
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = before; };
  }, [open]);
  if (!open) return null;
  // portal to <body>: the sticky header's backdrop-blur would otherwise trap this fixed overlay inside the header
  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose} role="dialog" aria-modal="true">
      {/* % of the overlay, not vh: vh ignores the phone browser's own bars, which pushed the title off the top */}
      <div className="rise flex max-h-[92%] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-cream sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-black/5 px-5 pt-3 pb-1">
          <h2 className="text-xl leading-[2.3] text-brand-900">{title}</h2>
          <button onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-black/5" aria-label="بند کریں">
            <X className="size-6" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-3 pb-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Toggle({ checked, onChange, label, sub }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; sub?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white p-3">
      <span>
        <span className="block">{label}</span>
        {sub && <span className="block text-sm text-ink/60">{sub}</span>}
      </span>
      <span className={cx('relative h-8 w-14 shrink-0 rounded-full transition', checked ? 'bg-brand-700' : 'bg-gray-300')}>
        <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className={cx('absolute top-1 size-6 rounded-full bg-white shadow transition-all', checked ? 'right-7' : 'right-1')} />
      </span>
    </label>
  );
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-brand-900">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-ink/60">{hint}</span>}
    </label>
  );
}

export const inputCls = 'w-full rounded-2xl border-2 border-gray-200 bg-white px-4 py-2 focus:border-brand-600 focus:outline-none';

export function ToastHost() {
  const items = useToasts((s) => s.items);
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx('rise pointer-events-auto max-w-md rounded-2xl px-4 py-2 text-white shadow-lg', t.tone === 'ok' ? 'bg-emerald-700' : t.tone === 'warn' ? 'bg-amber-700' : 'bg-gray-800')}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Collapse({ title, children, defaultOpen = false, icon }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean; icon?: ReactNode }) {
  return (
    <details open={defaultOpen} className="print-card group rounded-3xl bg-white p-4 shadow-sm [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-brand-900">
        <span className="flex items-center gap-2">{icon}{title}</span>
        <span className="text-xl transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  );
}

/** Show phone numbers / codes LTR inside RTL text */
export const Ltr = ({ children }: { children: ReactNode }) => <span className="ltr">{children}</span>;

export function fmtDate(d?: string | null) {
  if (!d) return '';
  try {
    return new Date(d).toLocaleDateString('ur-PK', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return d.slice(0, 10);
  }
}
