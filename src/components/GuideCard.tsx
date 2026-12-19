import { Footprints, HeartHandshake, MapPin, Phone, PlayCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Guide } from '../lib/rules/guide';
import { openHelp } from './HelpSheet';
import { telHref } from './phone';
import { Ltr } from './ui';

function Part({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 py-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-2xl leading-none text-brand-800" aria-hidden>{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-sm text-brand-700">{title}</div>
        {children}
      </div>
    </div>
  );
}

const ACTION = 'no-print mt-1 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-700 text-lg text-white';

/** Where to go · why · what to do. `step` replaces the to-do line when a facilitator (or her situation) set a specific one. */
export function GuideCard({ g, step }: { g: Guide; step?: string }) {
  const phone = g.centre?.contact_phone;
  return (
    <div className="print-card divide-y divide-black/5 rounded-3xl border-2 border-brand-700 bg-white px-4 py-1">
      <Part icon={<MapPin className="size-6" />} title="کہاں جانا ہے؟">
        <div className="text-xl text-brand-900">
          {g.kind === 'centre' ? <Link to={`/centres/${encodeURIComponent(g.centre!.id)}`}>{g.where_ur}</Link> : g.where_ur}
        </div>
        {(g.area_ur || g.tags_ur.length > 0) && <div className="text-sm text-ink/60">{[g.area_ur, ...g.tags_ur].filter(Boolean).join(' · ')}</div>}
        {phone && <div className="print-only"><Ltr>{phone}</Ltr></div>}
      </Part>
      <Part icon="💚" title="کیوں؟">
        <ul>{g.why_ur.map((w) => <li key={w}>✓ {w}</li>)}</ul>
      </Part>
      <Part icon={<Footprints className="size-6" />} title="کیا کرنا ہے؟">
        <p>{step ?? g.todo_ur}</p>
      </Part>
      <div className="no-print py-3">
        {g.kind === 'home' ? <Link to="/learn" className={ACTION}><PlayCircle className="size-6" /> سبق دیکھیں</Link>
          : phone ? <a href={telHref(phone)} className={ACTION}><Phone className="size-6" /> فون کریں</a>
          : <button type="button" onClick={openHelp} className={ACTION}><HeartHandshake className="size-6" /> مدد لیں</button>}
        <Link to="/centres" className="flex min-h-12 items-center justify-center text-brand-900 underline">دوسرے مراکز دیکھیں</Link>
      </div>
    </div>
  );
}
