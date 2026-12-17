import { Link2, Phone, Search, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { telHref } from '../../components/phone';
import { STATUS_UR } from '../../components/StatusStepper';
import { Badge, Button, Card, Empty, Field, inputCls, Ltr, PageTitle, Sheet, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { api, ApiError } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';
import { ago } from './util';

interface LearnerRow { id: string; display_name: string | null; phone_last4: string | null; district: string | null; created_at: string; assigned_facilitator: string | null }

export default function FacHome() {
  const nav = useNavigate();
  const me = useAuth((s) => s.userId);
  const [loading, setLoading] = useState(true);
  const [learners, setLearners] = useState<LearnerRow[]>([]);
  const [review, setReview] = useState<Set<string>>(new Set());
  const [help, setHelp] = useState<any[]>([]);
  const [follow, setFollow] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [link, setLink] = useState(false);
  const [lp, setLp] = useState({ phone: '', pin: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
    const [l, p, h, f] = await Promise.all([
      supabase.from('profiles').select('id,display_name,phone_last4,district,created_at,assigned_facilitator').eq('role', 'learner').order('created_at', { ascending: false }).limit(300),
      supabase.from('plans').select('learner_id').eq('needs_review', true).eq('status', 'draft'),
      supabase.from('help_requests').select('*').in('status', ['open', 'claimed']).order('created_at', { ascending: false }).limit(50),
      supabase.from('referrals').select('id,code,centre_name,status,updated_at,learner_id').eq('consent_followup', true).not('status', 'in', '(enrolled)').lt('updated_at', weekAgo).limit(50),
    ]);
    setLearners((l.data as LearnerRow[]) ?? []);
    setReview(new Set((p.data ?? []).map((x) => x.learner_id as string)));
    setHelp(h.data ?? []);
    setFollow(f.data ?? []);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const claim = async (id: string) => {
    try {
      const r = await api<{ learner_id: string | null }>('admin', 'claim-help', { id });
      toast('درخواست آپ کے نام ہو گئی', 'ok');
      if (r.learner_id) nav(`/f/learner/${r.learner_id}`);
      else void load();
    } catch { toast('نہیں ہو سکا', 'warn'); }
  };
  const close = async (id: string) => {
    await supabase!.from('help_requests').update({ status: 'closed' }).eq('id', id);
    void load();
  };
  const doLink = async () => {
    setBusy(true);
    try {
      const r = await api<{ learner_id: string }>('auth', 'link', lp);
      setLink(false);
      nav(`/f/learner/${r.learner_id}`);
    } catch (e) {
      toast(e instanceof ApiError && e.code === 'bad_pin' ? 'فون نمبر یا PIN غلط ہے' : e instanceof ApiError && e.code === 'locked' ? 'بہت زیادہ غلط کوششیں — 15 منٹ بعد' : 'نہیں ہو سکا', 'warn');
    } finally { setBusy(false); }
  };

  const shown = learners.filter((l) => !q || (l.display_name ?? '').includes(q) || (l.phone_last4 ?? '').includes(q));
  const mine = shown.filter((l) => l.assigned_facilitator === me);
  const others = shown.filter((l) => l.assigned_facilitator !== me);
  const nameOf = (id: string) => learners.find((l) => l.id === id)?.display_name || 'طالبہ';

  if (loading) return <Spinner />;

  const LearnerList = ({ rows }: { rows: LearnerRow[] }) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {rows.map((l) => (
        <Link key={l.id} to={`/f/learner/${l.id}`} className="flex items-center justify-between rounded-2xl bg-white p-3 shadow-sm hover:ring-2 hover:ring-brand-200">
          <span>
            {l.display_name || 'بغیر نام'} {l.phone_last4 && <span className="text-ink/50">(<Ltr>…{l.phone_last4}</Ltr>)</span>}
            <span className="block text-sm text-ink/60">{districtByKey(l.district ?? '')?.ur ?? '—'} · {ago(l.created_at)}</span>
          </span>
          {review.has(l.id) && <Badge tone="warn">جائزہ باقی</Badge>}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <PageTitle sub="اپنی طالبات کی مدد، پلان کا جائزہ اور فالو اپ">فیسلیٹیٹر ہوم</PageTitle>
      <div className="flex flex-wrap gap-2">
        <Button size="md" onClick={() => nav('/f/new')} icon={<UserPlus className="size-5" />}>نئی طالبہ رجسٹر کریں / مدد سے انٹیک</Button>
        <Button size="md" variant="secondary" onClick={() => setLink(true)} icon={<Link2 className="size-5" />}>موجودہ طالبہ کو جوڑیں</Button>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg text-brand-900">🆘 مدد کی درخواستیں ({help.length})</h2>
        {help.length === 0 && <Empty emoji="✅">کوئی نئی درخواست نہیں</Empty>}
        <div className="grid gap-2 sm:grid-cols-2">
          {help.map((h) => (
            <Card key={h.id} className="space-y-1 !p-3">
              <div className="flex items-center justify-between">
                <span>{h.display_name || (h.learner_id ? nameOf(h.learner_id) : 'مہمان')}</span>
                <Badge tone={h.status === 'open' ? 'warn' : 'grey'}>{h.status === 'open' ? 'نئی' : 'لی گئی'}</Badge>
              </div>
              <div className="text-sm">{h.reason} · {districtByKey(h.district ?? '')?.ur ?? ''} · {ago(h.created_at)}</div>
              {h.contact_phone && <a href={telHref(h.contact_phone)} className="inline-flex items-center gap-1 text-brand-800 underline"><Phone className="size-4" /><Ltr>{h.contact_phone}</Ltr></a>}
              <div className="flex gap-2">
                {h.status === 'open' && <Button size="sm" onClick={() => claim(h.id)}>میں لیتی ہوں</Button>}
                <Button size="sm" variant="ghost" onClick={() => close(h.id)}>مکمل / بند</Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {follow.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg text-brand-900">📞 فالو اپ (اجازت کے ساتھ، 7+ دن سے تبدیلی نہیں)</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {follow.map((r) => (
              <Link key={r.id} to={`/f/learner/${r.learner_id}`} className="rounded-2xl bg-white p-3 shadow-sm">
                {nameOf(r.learner_id)} — {r.centre_name} <Badge tone="grey">{STATUS_UR[r.status as keyof typeof STATUS_UR]}</Badge>
                <div className="text-sm text-ink/60">آخری تبدیلی: {ago(r.updated_at)}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg text-brand-900">👩 میری طالبات ({mine.length})</h2>
          <div className="relative w-56">
            <Search className="absolute right-3 top-3 size-4 text-ink/40" />
            <input className={`${inputCls} pr-9`} placeholder="نام یا آخری 4 ہندسے" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {mine.length === 0 ? <Empty>ابھی کوئی طالبہ آپ سے منسلک نہیں</Empty> : <LearnerList rows={mine} />}
      </section>
      {others.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg text-brand-900">دیگر طالبات ({others.length})</h2>
          <LearnerList rows={others} />
        </section>
      )}

      <Sheet open={link} onClose={() => setLink(false)} title="موجودہ طالبہ کو جوڑیں">
        <p className="mb-2 text-sm">طالبہ اپنی رضامندی سے اپنا فون نمبر اور PIN خود لکھے۔</p>
        <div className="space-y-2">
          <Field label="فون نمبر"><input className={`${inputCls} ltr text-left`} inputMode="tel" value={lp.phone} onChange={(e) => setLp({ ...lp, phone: e.target.value })} /></Field>
          <Field label="PIN"><input className={`${inputCls} ltr text-center`} type="password" inputMode="numeric" maxLength={4} value={lp.pin} onChange={(e) => setLp({ ...lp, pin: e.target.value.replace(/\D/g, '') })} /></Field>
          <Button className="w-full" size="md" loading={busy} onClick={doLink}>جوڑیں</Button>
        </div>
      </Sheet>
    </div>
  );
}
