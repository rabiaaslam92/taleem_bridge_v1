import { BookCheck, Hand, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HelpContent, openHelp } from '../../components/HelpSheet';
import { MicButton } from '../../components/MicButton';
import { SpeakButton } from '../../components/SpeakButton';
import { Button, Card, inputCls, PageTitle } from '../../components/ui';
import { FAQ_SEED } from '../../data/faq';
import { api, ApiError } from '../../lib/api';
import { logEvent } from '../../lib/learner';
import { matchFaq } from '../../lib/rules/localNlp';
import { REFUSAL_UR, isSafeguardingConcern } from '../../lib/rules/safety';
import { canRecord } from '../../lib/recorder';
import { useApp } from '../../store/app';

interface Msg {
  q: string;
  a?: string;
  sources?: { id: string; label_ur: string }[];
  refused?: boolean;
  safeguarding?: boolean;
  loading?: boolean;
  offline?: boolean;
}

const SUGGEST = [
  'کیا مجھے فیس دینی پڑے گی؟',
  'کیا میں ایک سال میں میٹرک کر سکتی ہوں؟',
  'میرے قریب کون سا مرکز ہے؟',
  'میرے پاس سرٹیفکیٹ نہیں تو کیا کروں؟',
  'کیا میں گھر سے سیکھ سکتی ہوں؟',
];

export default function Ask() {
  const { answers, pathway, consent } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const aiOk = consent?.ai_processing !== false;

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  // /ask?q=… (from search): ask that question once
  const [params, setParams] = useSearchParams();
  const asked = useRef(false);
  useEffect(() => {
    const pre = params.get('q');
    if (pre && !asked.current) { asked.current = true; setParams({}, { replace: true }); void send(pre); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (i: number, m: Partial<Msg>) => setMsgs((all) => all.map((x, j) => (j === i ? { ...x, ...m } : x)));

  const send = async (question: string) => {
    const text = question.trim();
    if (!text) return;
    setQ('');
    const i = msgs.length;
    setMsgs((m) => [...m, { q: text, loading: true }]);
    logEvent('ask_question');

    if (isSafeguardingConcern(text)) return update(i, { loading: false, safeguarding: true, refused: true });

    const offlineAnswer = () => {
      const hit = matchFaq(text, FAQ_SEED);
      if (hit) update(i, { loading: false, a: hit.a_ur, sources: [{ id: hit.id, label_ur: hit.q_ur }], offline: true });
      else update(i, { loading: false, a: REFUSAL_UR, refused: true, offline: true });
    };
    if (!aiOk) return offlineAnswer();

    try {
      const r = await api<{ answer_ur: string; refused: boolean; safeguarding?: boolean; sources: Msg['sources'] }>('ai', 'ask', {
        question: text, district: answers.district, province: answers.province, pathway: pathway?.output,
      });
      update(i, { loading: false, a: r.answer_ur, refused: r.refused, safeguarding: r.safeguarding, sources: r.sources });
      if (r.refused) logEvent('ask_refused');
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) update(i, { loading: false, a: 'آج کے سوالات کی حد پوری ہو گئی۔ کل دوبارہ پوچھیں، یا فیسلیٹیٹر سے بات کریں۔', refused: true });
      else offlineAnswer();
    }
  };

  return (
    <div className="space-y-3">
      <PageTitle sub="جواب صرف تصدیق شدہ معلومات سے دیے جاتے ہیں">💬 سوال پوچھیں</PageTitle>
      {!aiOk && <Card tone="sand" className="text-base">AI کی اجازت بند ہے، اس لیے صرف منظور شدہ عام سوالات کے جواب ملیں گے۔</Card>}

      {msgs.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {SUGGEST.map((s) => (
            <button key={s} onClick={() => send(s)} className="min-h-11 rounded-full bg-white px-4 text-right shadow-sm hover:bg-brand-50">{s}</button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {msgs.map((m, i) => (
          <div key={i} className="space-y-2">
            <div className="mr-8 rounded-3xl rounded-tr-md bg-brand-700 p-3 text-white" dir="auto">{m.q}</div>
            {m.loading && <Card className="ml-8 animate-pulse">جواب ڈھونڈ رہے ہیں…</Card>}
            {m.safeguarding && (
              <Card tone="rose" className="ml-2 space-y-2">
                <HelpContent />
              </Card>
            )}
            {!m.loading && !m.safeguarding && m.a && (
              <Card tone={m.refused ? 'sun' : 'white'} className="ml-8 space-y-2">
                <p>{m.a}</p>
                {m.sources && m.sources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 text-sm">
                    <BookCheck className="size-4 text-brand-700" /> ذرائع:
                    {m.sources.map((s) =>
                      s.id.startsWith('centre:') ? (
                        <Link key={s.id} to={`/centres/${encodeURIComponent(s.id.slice(7))}`} className="rounded-full bg-brand-50 px-2 underline">{s.label_ur}</Link>
                      ) : (
                        <span key={s.id} className="rounded-full bg-brand-50 px-2">{s.label_ur}</span>
                      ),
                    )}
                  </div>
                )}
                {m.offline && !m.refused && <p className="text-xs text-ink/50">یہ جواب منظور شدہ سوالات سے لیا گیا ہے۔</p>}
                <div className="no-print flex flex-wrap gap-2">
                  <SpeakButton compact text={m.a} />
                  {m.refused ? (
                    <Button size="sm" variant="warm" onClick={openHelp}>فیسلیٹیٹر سے بات کریں</Button>
                  ) : (
                    <button onClick={() => { logEvent('ai_flagged', { kind: 'answer' }); openHelp(); }} className="inline-flex min-h-11 items-center gap-1 rounded-full bg-gray-50 px-3 text-sm text-rose-800">
                      <Hand className="size-4" /> یہ صحیح نہیں ہے
                    </button>
                  )}
                </div>
              </Card>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="sticky bottom-24 space-y-2 rounded-3xl bg-cream/95 p-2 backdrop-blur">
        <div className="flex gap-2">
          <input dir={q ? 'auto' : 'rtl'} className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send(q)} placeholder="اردو یا رومن میں لکھیں…" maxLength={500} />
          <Button size="md" onClick={() => send(q)} aria-label="بھیجیں" icon={<Send className="size-5" />} />
        </div>
        {aiOk && canRecord() && <MicButton onText={send} label="بول کر پوچھیں" />}
      </div>
    </div>
  );
}
