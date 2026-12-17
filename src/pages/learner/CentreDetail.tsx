import type { ReactNode } from 'react';
import { ExternalLink, HeartHandshake, MessageCircle, Phone, Send } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { centreSpeech, FreshBadge } from '../../components/CentreCard';
import { openHelp } from '../../components/HelpSheet';
import { telHref, toIntl, waHref } from '../../components/phone';
import { SpeakButton } from '../../components/SpeakButton';
import { BackLink, More } from '../../components/Screen';
import { Button, Card, Empty, Ltr, Spinner } from '../../components/ui';
import { extraPhones } from '../../data/seedCentres';
import { useCentres } from '../../lib/centres';
import { createReferral } from '../../lib/learner';
import { CENTRE_TYPE_EMOJI, CENTRE_TYPE_UR, freshness } from '../../lib/rules/directory';
import { useApp } from '../../store/app';

const Row = ({ k, v }: { k: string; v?: ReactNode }) =>
  v ? (
    <div className="border-b border-black/5 py-2 last:border-0">
      <div className="text-sm text-ink/60">{k}</div>
      <div>{v}</div>
    </div>
  ) : null;

export default function CentreDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { items, loading } = useCentres();
  const referrals = useApp((s) => s.referrals);
  if (loading) return <Spinner />;
  const c = items.find((x) => x.id === id);
  if (!c) return <Empty>یہ مرکز فہرست میں نہیں ملا۔ <Link to="/centres" className="underline">واپس فہرست</Link></Empty>;

  const existing = referrals.find((r) => r.centre_id === c.id);
  const wa = toIntl(c.contact_whatsapp) ?? toIntl(c.contact_phone);
  const phones = [c.contact_phone, ...extraPhones(c.id)].filter(Boolean) as string[];
  const isEnglish = (s?: string | null) => !!s && /^[\x00-\x7F]+$/.test(s);

  const refer = () => {
    const r = createReferral(c);
    nav(`/referral/${r.id}`);
  };

  const f = freshness(c);
  const tags = [
    CENTRE_TYPE_UR[c.type],
    c.is_free ? '💰 مفت' : null,
    c.women_only ? '👩 صرف خواتین' : null,
    f.state === 'fresh' ? '✅ تصدیق شدہ' : '⚠️ تصدیق باقی',
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-4 pb-4">
      <BackLink to="/centres" />
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="grid size-16 place-items-center rounded-2xl bg-brand-100 text-4xl" aria-hidden>{CENTRE_TYPE_EMOJI[c.type]}</span>
        <h1 className="text-[1.6rem] leading-[2.2] text-brand-900">{c.name_ur}</h1>
        <div className="flex flex-wrap justify-center gap-1">
          {tags.map((t) => <span key={t} className="rounded-full bg-white px-3 text-sm leading-8 shadow-sm">{t}</span>)}
        </div>
        <SpeakButton pill text={centreSpeech(c)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {c.contact_phone && (
          <a href={telHref(c.contact_phone)} className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-brand-700 text-lg text-white shadow-[0_4px_0_#0e3f4c40]">
            <Phone className="size-6" /> فون کریں
          </a>
        )}
        {wa && (
          <a href={waHref(wa)} target="_blank" rel="noreferrer" className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-lg text-white shadow-[0_4px_0_#0e3f4c40]">
            <MessageCircle className="size-6" /> واٹس ایپ
          </a>
        )}
      </div>
      {existing ? (
        <Button variant="secondary" className="w-full" onClick={() => nav(`/referral/${existing.id}`)} icon={<Send className="size-5" />}>میرا ریفرل ({existing.code})</Button>
      ) : (
        <Button variant="secondary" className="w-full" onClick={refer} icon={<Send className="size-5" />}>داخلے کا پیغام بنائیں</Button>
      )}

      <More>
        <Card className="!p-0 !shadow-none">
          <Row k="📍 علاقہ" v={c.area_ur} />
          <Row k={isEnglish(c.address) ? '🏠 پتہ (انگریزی میں، جیسا NCHD نے دیا)' : '🏠 پتہ'} v={c.address && <span dir={isEnglish(c.address) ? 'ltr' : 'rtl'} className="block">{c.address}</span>} />
          <Row k="👤 رابطہ شخص" v={c.contact_person && <span dir="ltr" className="block text-right">{c.contact_person}</span>} />
          <Row k="📞 فون" v={phones.length ? <div className="flex flex-col">{phones.map((p) => <a key={p} href={telHref(p)} className="underline"><Ltr>{p}</Ltr></a>)}</div> : null} />
          <Row k="⏰ اوقات" v={c.timing_ur} />
          <Row k="💰 فیس" v={c.is_free ? 'مفت' : c.cost_ur || 'معلوم نہیں — مرکز سے پوچھیں'} />
          <Row k="✅ کون داخلہ لے سکتا ہے" v={c.eligibility_ur} />
          <Row k="👩 خواتین کے لیے" v={[c.women_only && 'صرف خواتین کے لیے', c.women_friendly_ur].filter(Boolean).join('۔ ')} />
          <Row k="🪑 نشستیں" v={{ available: 'دستیاب', limited: 'کم', full: 'پوری', unknown: 'معلوم نہیں' }[c.seats_status ?? 'unknown']} />
          <div className="pt-2"><FreshBadge f={f} source={c.source} /></div>
          {c.source_url && (
            <a href={c.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-brand-800 underline">
              <ExternalLink className="size-4" /> ماخذ
            </a>
          )}
        </Card>
        <p className="text-sm text-ink/60">⚠️ فیس اور اوقات مرکز سے خود پوچھ لیں۔ ہم داخلے کی ضمانت نہیں دیتے۔</p>
      </More>

      <button type="button" onClick={openHelp} className="mx-auto flex min-h-11 items-center gap-1 text-brand-900 underline">
        <HeartHandshake className="size-5" /> معاون میری مدد کرے
      </button>
    </div>
  );
}
