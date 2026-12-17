import { CalendarDays, Info, MapPin, MessageCircleQuestion, Route, Save, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AiBlock } from '../../components/AiBlock';
import { More, Screen } from '../../components/Screen';
import { Badge, cx, LinkButton } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { explainPathway, logEvent, templateExplanation } from '../../lib/learner';
import { GOAL_OPTIONS, GRADE_OPTIONS, STUDY_TIME_OPTIONS } from '../../lib/rules/options';
import type { Pathway as P, StageKey } from '../../lib/rules/types';
import { isDemo } from '../../lib/supabase';
import { useApp } from '../../store/app';

export const STAGE_EMOJI: Record<StageKey, string> = {
  literacy: '✍️', primary_eq: '📗', middle_eq: '📘', middle_cert: '📄', matric: '🎓', matric_prep: '🎓', inter: '🏅', skill: '🧵', job_ready: '💼',
};

/** Compact route: ① → ② → ③ with short names. */
function RouteDots({ p }: { p: P }) {
  return (
    <ol className="flex flex-wrap items-start justify-center gap-y-2">
      {p.stages.map((s, i) => {
        return (
          <li key={s.key + s.optional} className="flex items-start gap-1">
            {i > 0 && <span className="mt-2 text-sm text-ink/30" aria-hidden>←</span>}
            <span className="flex w-[4.1rem] flex-col items-center text-center">
              <span className={cx('grid size-11 place-items-center rounded-full text-xl', i === 0 ? 'bg-brand-100 ring-2 ring-brand-600' : s.optional ? 'bg-amber-100' : 'bg-white shadow-sm')}>
                {STAGE_EMOJI[s.key]}
              </span>
              <span className="text-sm leading-[1.9]">{s.optional ? `+ ${s.short_ur}` : s.short_ur}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Stages({ p }: { p: P }) {
  let n = 0;
  return (
    <ol className="space-y-3">
      {p.stages.map((s) => {
        if (!s.optional) n++;
        return (
          <li key={s.key + s.optional} className="flex gap-3">
            <span className={cx('mt-1 grid size-9 shrink-0 place-items-center rounded-full text-white', s.optional ? 'bg-amber-500' : 'bg-brand-700')}>{s.optional ? '+' : n}</span>
            <div>
              <div className="text-lg text-brand-900">{s.title_ur}</div>
              <div className="flex flex-wrap gap-2">
                <Badge>⏳ {s.duration_ur}</Badge>
                {s.optional && <Badge tone="warn">ساتھ ساتھ (اختیاری)</Badge>}
              </div>
              <p className="text-base text-ink/75">{s.description_ur}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function Pathway() {
  const { pathway, mode, answers } = useApp();
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    if (pathway && !pathway.explanation) void explainPathway();
    logEvent('pathway_viewed');
  }, [pathway?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pathway) return <Navigate to="/summary" replace />;
  const o = pathway.output;
  const exp = pathway.explanation;
  const tmpl = templateExplanation(o);
  const text = plain ? tmpl.text : exp?.text;
  const first = o.recommended.stages[0];

  const short = (opts: { value: string; ur: string; s?: string }[], v?: string) => {
    const x = opts.find((q) => q.value === v);
    return x ? (x.s ?? x.ur) : null;
  };
  const because = [
    short(GRADE_OPTIONS, answers.last_grade),
    short(GOAL_OPTIONS, answers.goal),
    short(STUDY_TIME_OPTIONS, answers.study_time),
    districtByKey(answers.district)?.ur,
  ].filter(Boolean) as string[];

  const say = [
    `آپ کا راستہ: ${o.recommended.title_ur}۔`,
    o.recommended.stages.map((s) => `${s.title_ur}، ${s.duration_ur}`).join('۔ '),
    o.why_ur.join(' '),
    o.next_step_ur,
    o.honest_notes_ur[0],
  ].join(' ');

  return (
    <Screen icon={Route} title="آپ کا راستہ" say={say}>
      {first && (
        <div className="rounded-3xl border-2 border-brand-200 bg-brand-50 p-5 text-center">
          <div className="text-5xl leading-[1.6]" aria-hidden>{STAGE_EMOJI[first.key]}</div>
          <div className="text-sm text-ink/60">پہلا قدم</div>
          <div className="text-2xl leading-[2.1] text-brand-900">{first.short_ur}</div>
          <div className="text-ink/70">{first.duration_ur}</div>
        </div>
      )}

      {o.recommended.stages.length > 1 && <RouteDots p={o.recommended} />}

      {because.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
          <span className="text-ink/60">کیونکہ آپ نے بتایا:</span>
          {because.map((b) => <span key={b} className="rounded-full bg-white px-3 leading-8 shadow-sm">{b}</span>)}
        </div>
      )}

      <div className="rounded-3xl border-2 border-brand-700 bg-white p-4 text-center">
        <div className="text-sm text-brand-800">اس ہفتے</div>
        <p className="text-lg">{o.next_step_ur.replace(/^اس ہفتے:\s*/, '')}</p>
      </div>

      <p className="flex items-center justify-center gap-2 rounded-2xl bg-amber-50 px-3 text-sm text-amber-900">
        <Info className="size-4 shrink-0" /> اندازہ ہے، داخلے کی ضمانت نہیں
      </p>

      <div className="grid gap-3">
        <LinkButton to="/centres" icon={<MapPin className="size-5" />} className="text-xl">قریبی مرکز دیکھیں</LinkButton>
        <LinkButton to="/plan" variant="secondary" icon={<CalendarDays className="size-5" />}>میرا پلان</LinkButton>
      </div>

      <More title="پورا راستہ اور وجہ">
        <div className="text-lg text-brand-800">{o.recommended.title_ur}</div>
        <p className="text-sm text-ink/60">{o.recommended.total_ur}</p>
        <Stages p={o.recommended} />
        <AiBlock text={text} why={exp?.why || o.why_ur.join(' ')} loading={!exp && !plain} isAI={!plain && !!exp?.model && exp.model !== 'template'} onUnclear={() => setPlain(true)} />
        <div className="rounded-2xl bg-amber-50 p-3">
          <div className="text-amber-900">🤝 سچی بات</div>
          {o.honest_notes_ur.map((h) => <p key={h}>{h}</p>)}
        </div>
        {o.confidence === 'low' && (
          <p className="rounded-2xl bg-brand-50 p-3">🧑‍🏫 کچھ باتیں واضح نہیں ({o.low_confidence_reasons_ur.join('، ')})۔ معاون آپ کا پلان دیکھ کر بہتر بنا سکتی ہیں۔</p>
        )}
      </More>

      {o.alternative && (
        <More title={`دوسرا راستہ: ${o.alternative.title_ur}`}>
          <p className="text-sm text-ink/60">{o.alternative.total_ur}</p>
          <Stages p={o.alternative} />
        </More>
      )}

      <More title="کاغذات، فیس اور مشورے">
        <div>📄 {o.documents_ur.join('، ')}</div>
        <p>💰 {o.cost_note_ur}</p>
        <p>🚌 {o.travel_note_ur}</p>
        <p>⏰ {o.study_note_ur}</p>
        {o.barrier_tips_ur.map((d) => <p key={d}>💡 {d}</p>)}
      </More>

      <div className="flex flex-wrap justify-center gap-x-4">
        <Link to="/ask" className="inline-flex min-h-11 items-center gap-1 text-brand-900 underline"><MessageCircleQuestion className="size-5" /> سوال پوچھیں</Link>
        {mode === 'guest' && !isDemo && (
          <Link to="/register?save=1" className="inline-flex min-h-11 items-center gap-1 text-brand-900 underline"><Save className="size-5" /> پلان محفوظ کریں</Link>
        )}
      </div>
      <p className="flex items-center justify-center gap-1 text-center text-xs text-ink/40"><Sparkles className="size-3" /> قواعد: <span className="ltr">{o.rule_version}</span></p>
    </Screen>
  );
}
