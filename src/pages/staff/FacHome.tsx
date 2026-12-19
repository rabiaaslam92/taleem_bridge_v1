import { Link2, Phone, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { More, Tile } from '../../components/Screen';
import { telHref } from '../../components/phone';
import { STATUS_UR } from '../../components/StatusStepper';
import { Badge, Button, Card, cx, Empty, Field, inputCls, Ltr, Sheet, Spinner } from '../../components/ui';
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
  const [sp, setSp] = useSearchParams();
  const [limit, setLimit] = useState(8);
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
  const groups = {
    mine: shown.filter((l) => l.assigned_facilitator === me),
    review: shown.filter((l) => review.has(l.id)),
    all: shown,
  };
  const want = sp.get('view') as keyof typeof groups | null;
  const view = want && want in groups ? want : learners.some((l) => l.assigned_facilitator === me) ? 'mine' : 'all';
  const nameOf = (id: string) => learners.find((l) => l.id === id)?.display_name || 'طالبہ';

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <Tile icon={UserPlus} tone="green" label="نئی طالبہ" to="/f/new" />
        <Tile icon={Link2} tone="blue" label="پرانی طالبہ" onClick={() => setLink(true)} />
      </div>

      {help.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg text-brand-900">🆘 مدد چاہیے <span className="ltr">{help.length}</span></h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {help.map((h) => (
              <Card key={h.id} className="!p-3">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-base">{h.display_name || (h.learner_id ? nameOf(h.learner_id) : 'مہمان')}</div>
                    <div className="text-sm text-ink/60">{h.reason} · {ago(h.created_at)}</div>
                  </div>
                  {h.contact_phone && <a href={telHref(h.contact_phone)} aria-label={`فون کریں ${h.contact_phone}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-700 text-white"><Phone className="size-5" /></a>}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {h.status === 'open' ? <Button size="sm" variant="soft" onClick={() => claim(h.id)}>میں لیتی ہوں</Button>
                    : learners.some((l) => l.id === h.learner_id) ? <Link to={`/f/learner/${h.learner_id}`} className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-brand-50 text-sm">صفحہ کھولیں</Link> : <span />}
                  <Button size="sm" variant="ghost" onClick={() => close(h.id)}>✓ ہو گیا</Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {follow.length > 0 && (
        <More title={<>📞 حال پوچھنا ہے <span className="ltr">{follow.length}</span></>}>
          {follow.map((r) => (
            <Link key={r.id} to={`/f/learner/${r.learner_id}`} className="block rounded-2xl bg-gray-50 p-3">
              {nameOf(r.learner_id)}
              <span className="block text-sm text-ink/60">{r.centre_name} · {STATUS_UR[r.status as keyof typeof STATUS_UR]} · {ago(r.updated_at)}</span>
            </Link>
          ))}
        </More>
      )}

      <section className="space-y-2">
        <h2 className="text-lg text-brand-900">👩 طالبات</h2>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm">
          {([['mine', 'میری'], ['review', 'پلان دیکھنا ہے'], ['all', 'سب']] as const).map(([v, l]) => (
            <button key={v} onClick={() => { setSp({ view: v }, { replace: true }); setLimit(8); }} className={cx('min-h-11 rounded-xl', view === v && 'bg-brand-700 text-white')}>
              {l} <span className="ltr text-sm opacity-75">{groups[v].length}</span>
            </button>
          ))}
        </div>
        <input className={inputCls} placeholder="نام یا فون کے آخری 4 ہندسے" aria-label="تلاش" value={q} onChange={(e) => setQ(e.target.value)} />
        {groups[view].length === 0 ? <Empty>کوئی طالبہ نہیں</Empty> : (
          <div className="grid gap-2 sm:grid-cols-2">
            {groups[view].slice(0, limit).map((l) => (
              <Link key={l.id} to={`/f/learner/${l.id}`} className="flex min-h-16 items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-sm">
                <span>
                  <span className="block text-base">{l.display_name || 'بغیر نام'}</span>
                  <span className="block text-sm text-ink/60">{districtByKey(l.district ?? '')?.ur ?? '—'}{l.phone_last4 && <> · <Ltr>…{l.phone_last4}</Ltr></>}</span>
                </span>
                {review.has(l.id) && <Badge tone="warn">پلان دیکھیں</Badge>}
              </Link>
            ))}
          </div>
        )}
        {groups[view].length > limit && <Button size="md" variant="secondary" className="w-full" onClick={() => setLimit(limit + 20)}>مزید دکھائیں</Button>}
      </section>

      <Sheet open={link} onClose={() => setLink(false)} title="پرانی طالبہ">
        <p className="mb-2 text-sm">طالبہ اپنا نمبر اور PIN خود لکھے۔</p>
        <div className="space-y-2">
          <Field label="فون نمبر"><input className={`${inputCls} ltr text-left`} inputMode="tel" value={lp.phone} onChange={(e) => setLp({ ...lp, phone: e.target.value })} /></Field>
          <Field label="PIN"><input className={`${inputCls} ltr text-center`} type="password" inputMode="numeric" maxLength={4} value={lp.pin} onChange={(e) => setLp({ ...lp, pin: e.target.value.replace(/\D/g, '') })} /></Field>
          <Button className="w-full" size="md" loading={busy} onClick={doLink}>کھولیں</Button>
        </div>
      </Sheet>
    </div>
  );
}
