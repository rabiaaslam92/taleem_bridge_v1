import { MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CENTRE_TYPE_EMOJI, CENTRE_TYPE_UR, freshness, type Freshness } from '../lib/rules/directory';
import type { Centre } from '../lib/rules/types';
import { telHref } from './phone';
import { Badge, fmtDate } from './ui';

export function FreshBadge({ f, source }: { f: Freshness; source: Centre['source'] }) {
  if (f.state === 'fresh') return <Badge tone="ok">✅ تصدیق: {fmtDate(f.date)}</Badge>;
  if (f.state === 'stale') return <Badge tone="warn">⚠️ تصدیق پرانی ہے ({fmtDate(f.date)})</Badge>;
  if (f.state === 'expired') return <Badge tone="rose">⚠️ معلومات بہت پرانی ہیں — فون کر کے تصدیق کریں</Badge>;
  if (source === 'nchd_website') return <Badge tone="grey">🌐 NCHD ویب سائٹ سے ({fmtDate(f.date)}) — فون پر تصدیق باقی</Badge>;
  return <Badge tone="grey">تصدیق باقی ہے</Badge>;
}

export function centreSpeech(c: Centre) {
  return [
    c.name_ur,
    CENTRE_TYPE_UR[c.type],
    c.area_ur && `علاقہ ${c.area_ur}`,
    c.timing_ur && `اوقات ${c.timing_ur}`,
    c.is_free ? 'فیس نہیں' : c.cost_ur && `فیس ${c.cost_ur}`,
    c.women_only && 'صرف خواتین کے لیے',
  ].filter(Boolean).join('۔ ');
}

/** Compact list card: picture · name · area · up to 3 tiny tags · call button. Details live on /centres/:id. */
export function CentreCard({ c, why, far }: { c: Centre; why?: string[]; far?: boolean }) {
  const f = freshness(c);
  const tags = [
    far && '🚌 دور ہے',
    c.is_free && '💰 مفت',
    c.women_only && '👩 صرف خواتین',
    f.state === 'fresh' ? '✅ تصدیق شدہ' : '⚠️ تصدیق باقی',
  ].filter(Boolean) as string[];
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-black/5 bg-white p-2 shadow-sm">
      <Link to={`/centres/${encodeURIComponent(c.id)}`} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-3xl" aria-hidden>{CENTRE_TYPE_EMOJI[c.type]}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-lg leading-[2] text-brand-900">{c.name_ur}</span>
          <span className="flex items-center gap-1 truncate text-sm leading-[1.9] text-ink/60">
            <MapPin className="size-3.5 shrink-0" />{c.area_ur || CENTRE_TYPE_UR[c.type]}
          </span>
          <span className="block truncate text-xs leading-[1.9] text-ink/70">{tags.join(' · ')}{why?.[0] ? ` · ${why[0]}` : ''}</span>
        </span>
      </Link>
      {c.contact_phone && (
        <a href={telHref(c.contact_phone)} aria-label={`فون کریں ${c.contact_phone}`} className="no-print grid size-12 shrink-0 place-items-center rounded-full bg-brand-700 text-white">
          <Phone className="size-5" />
        </a>
      )}
    </div>
  );
}
