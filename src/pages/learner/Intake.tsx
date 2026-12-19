import { ArrowLeft, Keyboard, SkipForward } from 'lucide-react';
import { BackLink } from '../../components/Screen';
import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AreaPicker } from '../../components/AreaPicker';
import { MicButton } from '../../components/MicButton';
import { PictureChoice } from '../../components/PictureChoice';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, cx, inputCls, Ltr } from '../../components/ui';
import { api } from '../../lib/api';
import { STEPS, stepByKey, stepQueue, type StepKey } from '../../lib/intakeSteps';
import {
  BARRIER_OPTIONS, CONTACT_OPTIONS, EVIDENCE_OPTIONS, GOAL_OPTIONS, GRADE_OPTIONS, READING_OPTIONS,
  SAFE_TIME_OPTIONS, STUDY_TIME_OPTIONS, TRAVEL_OPTIONS,
} from '../../lib/rules/options';
import { extractLocal } from '../../lib/rules/localNlp';
import type { IntakeAnswers } from '../../lib/rules/types';
import { canRecord } from '../../lib/recorder';
import { enqueue } from '../../lib/sync';
import { toast } from '../../lib/toast';
import { useApp } from '../../store/app';

function YesNo({ value, onChange, yes, no }: { value?: boolean; onChange: (v: boolean) => void; yes: string; no: string }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={cx('min-h-20 rounded-3xl border-2 text-lg shadow-sm', v ? 'border-emerald-200 bg-emerald-50/80' : 'border-amber-200 bg-amber-50/80', value === v && (v ? 'ring-4 ring-emerald-600' : 'ring-4 ring-amber-600'))}
        >
          {v ? `👍 ${yes}` : `✋ ${no}`}
        </button>
      ))}
    </div>
  );
}

export default function Intake() {
  const { key = '' } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const onlyMissing = sp.get('m') === '1';
  const back = sp.get('back');
  const { answers, setAnswers, consent, mode, learnerId } = useApp();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [contactPhone, setContactPhone] = useState('');

  const step = stepByKey(key);
  if (!consent?.data_use) return <Navigate to="/consent" replace />;
  if (!step) return <Navigate to="/summary" replace />;

  const visible = (k: StepKey) => { const s = stepByKey(k)!; return s.show ? s.show(answers) : true; };
  const stored: StepKey[] = onlyMissing ? JSON.parse(sessionStorage.getItem('tb-queue') || '[]') : [];
  const queue = (onlyMissing && stored.length ? stored : stepQueue(answers, false)).filter(visible);
  const idx = Math.max(0, queue.indexOf(step.key));
  const suffix = onlyMissing ? '?m=1' : '';

  const goNext = () => {
    if (back === 'summary') return nav('/summary');
    // use FRESH answers (a just-picked grade can reveal the certificate question)
    const fresh = useApp.getState().answers;
    const vis = (k: StepKey) => { const s = stepByKey(k)!; return s.show ? s.show(fresh) : true; };
    const q = onlyMissing && stored.length ? stored : stepQueue(fresh, false);
    const order = STEPS.map((s) => s.key);
    const after = order.slice(order.indexOf(step.key) + 1).find((k) => q.includes(k) && vis(k));
    nav(after ? `/intake/${after}${suffix}` : '/summary');
  };
  const goBack = () => {
    if (idx > 0) nav(`/intake/${queue[idx - 1]}${suffix}`);
    else nav(onlyMissing ? '/speak' : '/start');
  };

  const pick = (p: Partial<IntakeAnswers>, auto = false) => {
    setAnswers(p);
    if (auto) setTimeout(goNext, 350);
  };

  const aiOk = consent.ai_processing;
  const understand = async (text: string) => {
    setBusy(true);
    let fields: IntakeAnswers;
    try {
      const r = await api<{ fields: IntakeAnswers }>('ai', 'intake', { text, mode: 'question', question_key: step.key }, 25000);
      fields = r.fields;
    } catch {
      fields = extractLocal(text);
    }
    setBusy(false);
    const merged = { ...useApp.getState().answers, ...fields };
    setAnswers(fields);
    if (step.done(merged)) toast('✓ سمجھ گئے۔ دیکھ لیں، پھر "آگے" دبائیں۔', 'ok');
    else toast('معاف کیجیے، پوری بات سمجھ نہیں آئی۔ نیچے تصویر چن لیں۔', 'warn');
  };

  const saveContactPhone = () => {
    if (mode === 'learner' && learnerId && contactPhone.trim()) {
      enqueue({ table: 'profiles', kind: 'update', row: { contact_phone: contactPhone.trim() }, match: { id: learnerId } });
    }
  };

  const body = () => {
    switch (step.key) {
      case 'last_grade':
        return <PictureChoice options={GRADE_OPTIONS} value={answers.last_grade} onChange={(v) => pick({ last_grade: v as IntakeAnswers['last_grade'] }, true)} />;
      case 'evidence':
        return <PictureChoice options={EVIDENCE_OPTIONS} cols={3} value={answers.evidence} onChange={(v) => pick({ evidence: v as IntakeAnswers['evidence'] }, true)} />;
      case 'reading':
        return <PictureChoice options={READING_OPTIONS} cols={3} value={answers.reading} onChange={(v) => pick({ reading: v as IntakeAnswers['reading'] }, true)} />;
      case 'location':
        return (
          <div className="space-y-4">
            <AreaPicker province={answers.province} district={answers.district} area={answers.area_text} onChange={(v) => setAnswers(v)} />
            <div className="text-center text-lg text-brand-900">کیسے جا سکتی ہیں؟</div>
            <PictureChoice options={TRAVEL_OPTIONS} value={answers.travel} onChange={(v) => pick({ travel: v as IntakeAnswers['travel'] })} />
          </div>
        );
      case 'study_time':
        return <PictureChoice options={STUDY_TIME_OPTIONS} value={answers.study_time} onChange={(v) => pick({ study_time: v as IntakeAnswers['study_time'] }, true)} />;
      case 'goal':
        return <PictureChoice options={GOAL_OPTIONS} value={answers.goal} onChange={(v) => pick({ goal: v as IntakeAnswers['goal'] }, true)} />;
      case 'barriers':
        return <PictureChoice multi options={BARRIER_OPTIONS} value={answers.barriers} onChange={(v) => pick({ barriers: v as IntakeAnswers['barriers'] })} />;
      case 'contact':
        return (
          <div className="space-y-4">
            <PictureChoice options={CONTACT_OPTIONS} value={answers.contact_method} onChange={(v) => pick({ contact_method: v as IntakeAnswers['contact_method'] })} />
            {answers.contact_method && answers.contact_method !== 'none' && (
              <>
                <div className="text-center text-lg text-brand-900">کس وقت؟</div>
                <PictureChoice cols={3} options={SAFE_TIME_OPTIONS} value={answers.safe_time} onChange={(v) => pick({ safe_time: v as IntakeAnswers['safe_time'] })} />
              </>
            )}
          </div>
        );
      case 'consent':
        return (
          <div className="space-y-4">
            <div>
              <div className="mb-2 text-center text-lg text-brand-900">مرکز سے جوڑیں؟</div>
              <YesNo value={answers.consent_referral} onChange={(v) => setAnswers({ consent_referral: v })} yes="ہاں" no="ابھی نہیں" />
            </div>
            <div>
              <div className="mb-2 text-center text-lg text-brand-900">بعد میں حال پوچھیں؟</div>
              <YesNo value={answers.consent_followup} onChange={(v) => setAnswers({ consent_followup: v })} yes="ہاں" no="نہیں" />
            </div>
            {mode === 'learner' && answers.consent_followup && (answers.contact_method === 'call' || answers.contact_method === 'whatsapp') && (
              <Card tone="sand" className="space-y-2">
                <label className="block">فالو اپ کے لیے فون نمبر (اختیاری)</label>
                <input className={`${inputCls} ltr text-left`} inputMode="tel" placeholder="03XX-XXXXXXX" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} maxLength={16} />
                <p className="text-sm text-ink/60">یہ نمبر صرف آپ کی فیسلیٹیٹر دیکھ سکیں گی، اور صرف آپ کے بتائے ہوئے وقت پر رابطہ ہوگا۔</p>
              </Card>
            )}
          </div>
        );
    }
  };

  const isLast = idx === queue.length - 1;

  const canGo = step.done(answers) || step.key === 'consent';
  const next = () => {
    if (step.key === 'consent') {
      if (answers.consent_referral === undefined) setAnswers({ consent_referral: false, consent_followup: false });
      saveContactPhone();
    }
    goNext();
  };

  return (
    <div className="space-y-4 pb-4">
      <BackLink onClick={goBack} />
      <div>
        <div className="mb-1 text-center text-sm text-ink/60">سوال <Ltr>{idx + 1} / {queue.length}</Ltr></div>
        <div className="flex gap-1" aria-hidden dir="rtl">
          {queue.map((k, i) => <span key={k} className={cx('h-2 flex-1 rounded-full', i <= idx ? 'bg-brand-600' : 'bg-brand-100')} />)}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-[1.75rem] leading-[2.2] text-brand-900">{step.title_ur}</h1>
        <SpeakButton text={`${step.q_ur} ${step.why_ur}`} audioKey={`q-${step.key}`} pill />
        {mode === 'assisted' && <p className="text-sm text-violet-800">معاون: سوال پڑھ کر سنائیں۔ ہر جواب اختیاری ہے۔</p>}
      </div>

      {body()}

      {typing && (
        <div className="flex gap-2">
          <input className={inputCls} value={typed} onChange={(e) => setTyped(e.target.value)} dir={typed ? 'auto' : 'rtl'} placeholder="اردو یا رومن میں لکھیں…" maxLength={300} autoFocus />
          <Button size="md" loading={busy} onClick={() => typed.trim() && understand(typed)}>بھیجیں</Button>
        </div>
      )}

      <Button className="w-full text-xl" disabled={!canGo} onClick={next} icon={<ArrowLeft className="size-6" />}>
        {isLast || back === 'summary' ? 'مکمل' : 'آگے'}
      </Button>

      <div className="no-print flex flex-wrap items-center justify-center gap-x-4">
        {aiOk && step.key !== 'consent' && canRecord() && <MicButton subtle label="بولیں" onText={understand} disabled={busy} />}
        {aiOk && step.key !== 'consent' && (
          <button type="button" onClick={() => setTyping((v) => !v)} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-brand-900 hover:bg-brand-50">
            <Keyboard className="size-5" /> لکھیں
          </button>
        )}
        {!canGo && (
          <button type="button" onClick={goNext} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-brand-900 hover:bg-brand-50">
            <SkipForward className="size-5" /> چھوڑ دیں
          </button>
        )}
      </div>
    </div>
  );
}
