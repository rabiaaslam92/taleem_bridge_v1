/* "بول کر بتائیں" — the learner explains her education and wishes once, in her own words.
 * Whisper transcribes, AI fills the form (values validated against fixed options), rules build the roadmap.
 * Only questions that are still missing are asked afterwards; the learner always confirms the summary. */
import { Check, Keyboard, Mic, RotateCcw, Sparkles } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { HelpContent } from '../../components/HelpSheet';
import { MicButton } from '../../components/MicButton';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, inputCls, PageTitle } from '../../components/ui';
import { api } from '../../lib/api';
import { stepQueue } from '../../lib/intakeSteps';
import { logEvent } from '../../lib/learner';
import { extractLocal } from '../../lib/rules/localNlp';
import { isSafeguardingConcern } from '../../lib/rules/safety';
import type { IntakeAnswers } from '../../lib/rules/types';
import { canRecord } from '../../lib/recorder';
import { useApp } from '../../store/app';
import { AnswerChips } from './Summary';

const GUIDE = 'اپنے بارے میں اپنی زبان میں بتائیں۔ آپ نے کتنا پڑھا؟ آپ کہاں رہتی ہیں؟ آپ کیا سیکھنا چاہتی ہیں؟ ہفتے میں کتنا وقت ہے؟ اور پڑھائی میں کیا مشکلات ہیں؟ جب بات ختم ہو جائے تو بٹن دوبارہ دبا دیں۔';
const EXAMPLE = 'مثال: "میں نے پانچویں جماعت تک پڑھا تھا۔ میں راولپنڈی میں رہتی ہوں۔ میرے دو چھوٹے بچے ہیں۔ میں میٹرک کرنا چاہتی ہوں۔ روز ایک گھنٹہ پڑھ سکتی ہوں، لیکن فیس کی فکر ہے۔"';

const TOPICS = [
  ['📚', 'کتنا پڑھا'], ['📍', 'کہاں رہتی ہیں'], ['🎯', 'کیا سیکھنا ہے'], ['⏰', 'کتنا وقت ہے'], ['🚧', 'کیا مشکلات ہیں'],
];

interface Result { fields: IntakeAnswers; follow_up_ur: string | null; summary_ur: string | null; safeguarding: boolean; fallback: boolean }

export default function Speak() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const typeMode = sp.get('type') === '1' || !canRecord();
  const { consent, answers, setAnswers, set } = useApp();
  const [text, setText] = useState(answers.own_words ?? '');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [askedFollowUp, setAskedFollowUp] = useState(false);
  const [safe, setSafe] = useState(false);

  if (!consent?.data_use) return <Navigate to="/consent" replace />;
  if (!consent.ai_processing) return <Navigate to="/intake/last_grade" replace />;

  const process = async (t: string) => {
    const story = t.trim();
    if (story.length < 5) return;
    setBusy(true);
    let r: Result;
    try {
      r = await api<Result>('ai', 'intake', { text: story, mode: 'story' }, 30000);
    } catch {
      r = { fields: extractLocal(story), follow_up_ur: null, summary_ur: null, safeguarding: isSafeguardingConcern(story), fallback: true };
    }
    setBusy(false);
    setAnswers({ ...r.fields, own_words: story });
    set({ storySummary: r.summary_ur, intakeSource: 'voice_free' });
    setRes(r);
    if (r.safeguarding) setSafe(true);
    logEvent('voice_story_used', { fields: Object.keys(r.fields).length, fallback: r.fallback });
  };

  const append = (t: string) => {
    const next = text ? `${text} ${t}` : t;
    setText(next);
    void process(next);
  };

  const proceed = () => {
    const a = useApp.getState().answers;
    const q = stepQueue(a, true);
    // if the grade is still unknown, the certificate question may become relevant after she picks it
    if (q.includes('last_grade') && !q.includes('evidence')) q.splice(q.indexOf('last_grade') + 1, 0, 'evidence');
    sessionStorage.setItem('tb-queue', JSON.stringify(q));
    nav(q.length ? `/intake/${q[0]}?m=1` : '/summary');
  };

  const missingCount = stepQueue(useApp.getState().answers, true).filter((k) => k !== 'consent').length;

  if (safe) {
    return (
      <div className="space-y-3">
        <PageTitle>آپ کی حفاظت سب سے اہم ہے</PageTitle>
        <HelpContent />
        <Button variant="secondary" className="w-full" onClick={() => setSafe(false)}>میں محفوظ ہوں — پڑھائی کا پلان جاری رکھیں</Button>
      </div>
    );
  }

  return (
    <Screen icon={typeMode ? Keyboard : Mic} title={typeMode ? 'لکھ کر بتائیں' : 'بول کر بتائیں'} say={`${GUIDE} ${EXAMPLE}`} audioKey="speak-guide" back="/start">
      {!res && (
        <div className="flex flex-wrap justify-center gap-2">
          {TOPICS.map(([e, t]) => <span key={t} className="rounded-full bg-white px-3 text-base leading-10 shadow-sm">{e} {t}</span>)}
        </div>
      )}

      {!typeMode && !res && (
        <div className="flex flex-col items-center gap-2 py-2">
          <MicButton big maxSeconds={120} onText={append} label="دبائیں اور بولیں" disabled={busy} />
          <p className="text-sm text-ink/60">بات ختم ہو تو دوبارہ دبائیں</p>
        </div>
      )}

      {(typeMode || text) && !res && (
        <div className="space-y-2">
          {!typeMode && <div className="text-center text-sm text-ink/60">ہم نے یہ سنا (ٹھیک کر سکتی ہیں):</div>}
          <textarea className={`${inputCls} min-h-40`} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} placeholder="میں نے … جماعت تک پڑھا…" aria-label="اپنے بارے میں لکھیں" />
          <Button className="w-full text-xl" loading={busy} disabled={text.trim().length < 5} onClick={() => process(text)} icon={<Sparkles className="size-5" />}>
            فارم بھریں
          </Button>
        </div>
      )}

      {busy && res === null && <p className="text-center text-brand-800">آپ کی بات سمجھ رہے ہیں…</p>}

      {res && (
        <div className="rise space-y-3">
          <Card className="space-y-2">
            <div className="text-center text-lg text-brand-900">✅ ہم نے یہ سمجھا</div>
            {res.summary_ur && <p>{res.summary_ur}</p>}
            <AnswerChips answers={useApp.getState().answers} />
            {res.fallback && <p className="text-sm text-amber-800">کمپیوٹر کی مدد ابھی دستیاب نہیں تھی، اس لیے کچھ باتیں سادہ طریقے سے سمجھی گئیں۔ اگلے سوالوں میں تصدیق کر لیں۔</p>}
          </Card>

          {res.follow_up_ur && !askedFollowUp && missingCount > 0 && (
            <Card tone="sun" className="space-y-2">
              <p className="text-lg">🙂 {res.follow_up_ur}</p>
              <div className="flex flex-wrap items-center gap-2">
                <SpeakButton compact text={res.follow_up_ur} />
                {!typeMode && <MicButton onText={(t) => { setAskedFollowUp(true); append(t); }} label="جواب بولیں" />}
                <Button variant="ghost" size="md" onClick={() => setAskedFollowUp(true)}>چھوڑ دیں</Button>
              </div>
            </Card>
          )}

          <Button className="w-full" onClick={proceed} icon={<Check className="size-5" />}>
            {missingCount > 0 ? `ٹھیک ہے — باقی ${missingCount} سوال` : 'ٹھیک ہے، آگے'}
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => { setRes(null); setText(''); setAnswers({ own_words: undefined }); }} icon={<RotateCcw className="size-5" />}>
            دوبارہ بتاؤں
          </Button>
        </div>
      )}
    </Screen>
  );
}
