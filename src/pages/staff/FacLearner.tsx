/* Facilitator: one learner — summary, pathway, plan review/override (logged), referrals, notes, PIN reset. */
import { CheckCircle2, KeyRound, Pencil, Phone, Play, Plus, Save, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { More } from '../../components/Screen';
import { telHref } from '../../components/phone';
import { StatusStepper } from '../../components/StatusStepper';
import { Badge, Button, Card, Empty, Field, inputCls, Ltr, PageTitle, Sheet, Spinner } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { api } from '../../lib/api';
import { STEPS } from '../../lib/intakeSteps';
import { hydrateLearner } from '../../lib/learner';
import type { IntakeAnswers, PlanQuarter, ReferralStatus, RuleOutput } from '../../lib/rules/types';
import { supabase } from '../../lib/supabase';
import { toast } from '../../lib/toast';
import { useAuth } from '../../store/auth';
import { answerText } from '../learner/Summary';
import { ago } from './util';

interface PlanRow { id: string; content: { quarters: PlanQuarter[]; weekly_step_ur: string; tips_ur: string[]; honest_note_ur: string }; progress: Record<string, string>; status: string; review_note: string | null; needs_review: boolean; updated_at: string }

export default function FacLearner() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const { userId: me, role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [p, setP] = useState<any>(null);
  const [intake, setIntake] = useState<{ answers: IntakeAnswers; source: string; completed_at: string } | null>(null);
  const [pw, setPw] = useState<{ output: RuleOutput; ai_explanation: string | null } | null>(null);
  const [plan, setPlan] = useState<PlanRow | null>(null);
  const [edit, setEdit] = useState<PlanRow['content'] | null>(null);
  const [reason, setReason] = useState('');
  const [refs, setRefs] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [a, b, c, d, e, f] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
      supabase.from('intakes').select('*').eq('learner_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('pathway_outputs').select('*').eq('learner_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('plans').select('*').eq('learner_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('referrals').select('*').eq('learner_id', id).order('created_at', { ascending: false }),
      supabase.from('facilitator_notes').select('*').eq('learner_id', id).order('created_at', { ascending: false }),
    ]);
    setP(a.data); setIntake(b.data); setPw(c.data); setPlan(d.data as PlanRow | null); setEdit(d.data ? structuredClone(d.data.content) : null);
    setRefs(e.data ?? []); setNotes(f.data ?? []);
    setLoading(false);
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <Spinner />;
  if (!p) return <Empty>یہ طالبہ نہیں ملی یا آپ کو اجازت نہیں۔</Empty>;

  const assisted = async () => {
    const has = await hydrateLearner(id, 'assisted');
    nav(has ? '/home' : '/start');
  };

  const addNote = async (text: string, override = false) => {
    await supabase!.from('facilitator_notes').insert({ learner_id: id, facilitator_id: me, note: text, override_flag: override });
  };

  const approve = async () => {
    if (!plan) return;
    setBusy(true);
    await supabase!.from('plans').update({ status: 'reviewed', needs_review: false, reviewed_by: me, reviewed_at: new Date().toISOString(), review_note: reason || null }).eq('id', plan.id);
    await addNote(`پلان منظور کیا${reason ? `: ${reason}` : ''}`);
    setBusy(false); setReason(''); toast('پلان منظور ہو گیا', 'ok'); void load();
  };

  const override = async () => {
    if (!plan || !edit) return;
    if (reason.trim().length < 5) return toast('تبدیلی کی وجہ لکھنا ضروری ہے', 'warn');
    setBusy(true);
    await supabase!.from('plans').update({ content: edit, status: 'overridden', needs_review: false, reviewed_by: me, reviewed_at: new Date().toISOString(), review_note: reason }).eq('id', plan.id);
    await addNote(`پلان میں تبدیلی: ${reason}`, true);
    await supabase!.from('ai_audit_log').insert({ user_id: id, feature: 'human_override', human_override: { by: me, reason, before: plan.content, after: edit } });
    setBusy(false); setReason(''); toast('تبدیلی محفوظ ہو گئی', 'ok'); setEditing(false); void load();
  };

  const setQ = (qi: number, fn: (q: PlanQuarter) => PlanQuarter) => edit && setEdit({ ...edit, quarters: edit.quarters.map((q, i) => (i === qi ? fn(q) : q)) });

  const refStatus = async (rid: string, s: ReferralStatus) => {
    await supabase!.from('referrals').update({ status: s, updated_at: new Date().toISOString() }).eq('id', rid);
    await supabase!.from('referral_events').insert({ referral_id: rid, status: s, actor: me, note: 'فیسلیٹیٹر نے اپ ڈیٹ کیا' });
    void load();
  };

  const resetPin = async () => {
    setBusy(true);
    try {
      await api('auth', 'reset', { learner_id: id, new_pin: newPin });
      toast('نیا PIN لگ گیا۔ طالبہ کو بتا دیں۔', 'ok');
      setPinOpen(false); setNewPin(''); void load();
    } catch { toast('PIN نہیں بدلا جا سکا (آسان PIN جیسے 1234 قبول نہیں)', 'warn'); }
    finally { setBusy(false); }
  };

  const del = async () => {
    if (!confirm('کیا واقعی اس طالبہ کا سارا ڈیٹا ہمیشہ کے لیے ختم کرنا ہے؟ (صرف طالبہ کی درخواست پر)')) return;
    await api('account', 'delete', { learner_id: id });
    toast('ڈیٹا ختم کر دیا گیا', 'ok');
    nav('/f');
  };

  const a = intake?.answers ?? {};
  return (
    <div className="space-y-4">
      <PageTitle
        sub={<>{districtByKey(p.district ?? a.district ?? '')?.ur ?? '—'}{p.phone_last4 && <> · <Ltr>…{p.phone_last4}</Ltr></>}</>}
        action={plan && <Badge tone={plan.status === 'draft' ? (plan.needs_review ? 'warn' : 'grey') : 'ok'}>{plan.status === 'draft' ? (plan.needs_review ? 'جائزہ باقی' : 'مسودہ') : plan.status === 'reviewed' ? 'منظور شدہ' : 'تبدیل شدہ'}</Badge>}
      >
        {p.display_name || 'بغیر نام'}
      </PageTitle>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button size="md" onClick={assisted} icon={<Play className="size-4" />}>ساتھ بیٹھ کر ایپ کھولیں</Button>
        {p.contact_phone && <a href={telHref(p.contact_phone)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-brand-200 bg-white px-4 text-brand-900"><Phone className="size-4" /> فون کریں</a>}
      </div>

      {plan && edit && (
        <Card className="space-y-3">
          <h2 className="text-lg text-brand-900">📅 اس کا پلان</h2>
          {!editing ? (
            <>
              <p className="rounded-2xl bg-brand-50 p-3">{plan.content.weekly_step_ur}</p>
              <ol className="space-y-1">
                {plan.content.quarters.map((q) => {
                  const n = q.milestones.filter((m) => plan.progress?.[m.id]).length;
                  return <li key={q.q} className="flex items-center justify-between gap-2"><span><span className="text-sm text-ink/60">{q.months_ur}</span> · {q.title_ur}</span><span className="ltr text-sm text-ink/50">{n}/{q.milestones.length}</span></li>;
                })}
              </ol>
              {plan.review_note && <p className="text-sm text-ink/60">📝 {plan.review_note}</p>}
              <div className="grid grid-cols-2 gap-2">
                {plan.status === 'draft' && <Button size="md" loading={busy} onClick={approve} icon={<CheckCircle2 className="size-4" />}>ٹھیک ہے</Button>}
                <Button size="md" variant="secondary" onClick={() => setEditing(true)} icon={<Pencil className="size-4" />}>بدلیں</Button>
              </div>
            </>
          ) : (
            <>
          <Field label="اس ہفتے کا قدم">
            <input className={inputCls} value={edit.weekly_step_ur} onChange={(e) => setEdit({ ...edit, weekly_step_ur: e.target.value })} />
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            {edit.quarters.map((q, qi) => (
              <div key={q.q} className="space-y-1 rounded-2xl bg-gray-50 p-3">
                <input className={inputCls} value={q.title_ur} onChange={(e) => setQ(qi, (x) => ({ ...x, title_ur: e.target.value }))} aria-label={`سہ ماہی ${q.q} عنوان`} />
                {q.milestones.map((m, mi) => (
                  <div key={m.id} className="flex items-center gap-1">
                    <span className="w-5 text-center">{plan.progress?.[m.id] ? '✅' : '◻️'}</span>
                    <input className={inputCls} value={m.text_ur} onChange={(e) => setQ(qi, (x) => ({ ...x, milestones: x.milestones.map((y, j) => (j === mi ? { ...y, text_ur: e.target.value } : y)) }))} />
                    <button aria-label="ہٹائیں" className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-rose-50" onClick={() => setQ(qi, (x) => ({ ...x, milestones: x.milestones.filter((_, j) => j !== mi) }))}>✕</button>
                  </div>
                ))}
                <button className="flex min-h-10 items-center gap-1 text-sm text-brand-800" onClick={() => setQ(qi, (x) => ({ ...x, milestones: [...x.milestones, { id: `q${x.q}-f${Date.now()}`, text_ur: '' }] }))}>
                  <Plus className="size-4" /> قدم شامل کریں
                </button>
              </div>
            ))}
          </div>
          <Field label="کیوں بدلا؟ (طالبہ کو بھی نظر آئے گا)">
            <textarea className={`${inputCls} min-h-20`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Button size="md" loading={busy} onClick={override} icon={<Save className="size-4" />}>محفوظ کریں</Button>
            <Button size="md" variant="ghost" onClick={() => { setEditing(false); setReason(''); setEdit(structuredClone(plan.content)); }}>رہنے دیں</Button>
          </div>
            </>
          )}
        </Card>
      )}

      <More title={<>🏫 مراکز سے رابطہ <span className="ltr text-ink/50">{refs.length}</span></>}>
        {refs.length === 0 && <p className="text-ink/60">کوئی ریفرل نہیں</p>}
        {refs.map((r) => (
          <div key={r.id} className="space-y-1 rounded-2xl bg-gray-50 p-3">
            <div className="flex justify-between"><span>{r.centre_name}</span><span className="text-sm"><Ltr>{r.code}</Ltr> · {r.consent_followup ? 'فالو اپ کی اجازت ✅' : 'فالو اپ نہیں ❌'}</span></div>
            <StatusStepper status={r.status} onChange={(s) => refStatus(r.id, s)} />
          </div>
        ))}
      </More>
      <More title="⭐ راستہ">
          {!pw ? <p className="text-ink/60">ابھی راستہ نہیں بنا</p> : (
            <>
              <div>{pw.output.recommended.title_ur} — {pw.output.recommended.total_ur}</div>
              <ol className="list-decimal pr-5">{pw.output.recommended.stages.map((s) => <li key={s.key}>{s.title_ur} ({s.duration_ur}){s.optional ? ' — اختیاری' : ''}</li>)}</ol>
              {pw.output.confidence === 'low' && <Badge tone="warn">کم یقین: {pw.output.low_confidence_reasons_ur.join('، ')}</Badge>}
              {pw.ai_explanation && <p className="rounded-xl bg-brand-50 p-2 text-sm">🤖 AI وضاحت: {pw.ai_explanation}</p>}
              <p className="text-xs text-ink/50">قواعد: <span className="ltr">{pw.output.rule_version}</span></p>
            </>
          )}
      </More>
      <More title={<>📋 اس نے کیا بتایا {intake && <span className="text-sm text-ink/50">({ago(intake.completed_at)})</span>}</>}>
          {!intake ? <p className="text-ink/60">ابھی انٹیک نہیں ہوا</p> : STEPS.map((s) => (
            <div key={s.key} className="flex justify-between gap-2 border-b border-black/5 py-1 last:border-0">
              <span className="text-ink/60">{s.q_ur.split('؟')[0]}</span>
              <span className="text-left">{answerText(s.key, a) || '—'}</span>
            </div>
          ))}
      </More>
      <More title={<>📝 نوٹس <span className="ltr text-ink/50">{notes.length}</span></>}>
        <div className="flex gap-2">
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="نیا نوٹ…" maxLength={500} />
          <Button size="md" onClick={async () => { if (!note.trim()) return; await addNote(note.trim()); setNote(''); void load(); }}>شامل</Button>
        </div>
        {notes.map((n) => (
          <div key={n.id} className="border-b border-black/5 py-1 text-sm last:border-0">
            {n.override_flag && <Badge tone="warn">تبدیلی</Badge>} {n.note} <span className="text-ink/50">· {ago(n.created_at)}</span>
          </div>
        ))}
      </More>
      {(p.phone_hash || role === 'admin') && (
        <More title="⚙️ اکاؤنٹ">
          {p.phone_hash && <Button size="md" variant="secondary" className="w-full" onClick={() => setPinOpen(true)} icon={<KeyRound className="size-4" />}>PIN بدلیں</Button>}
          {role === 'admin' && <Button size="md" variant="ghost" className="w-full" onClick={del} icon={<Trash2 className="size-4" />}>سارا ڈیٹا ختم کریں</Button>}
        </More>
      )}

      <Sheet open={pinOpen} onClose={() => setPinOpen(false)} title="نیا PIN">
        <p className="mb-2 text-sm">صرف طالبہ کی درخواست پر اور اس کی شناخت کی تصدیق کے بعد۔ نیا PIN طالبہ خود چنے۔</p>
        <input className={`${inputCls} ltr mb-2 text-center text-2xl`} type="password" inputMode="numeric" maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} />
        <Button className="w-full" size="md" loading={busy} disabled={newPin.length !== 4} onClick={resetPin}>PIN بدلیں</Button>
      </Sheet>
    </div>
  );
}
