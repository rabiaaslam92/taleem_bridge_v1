/* Rules viewer + tester. Rules are versioned in code (src/lib/rules) so every change is reviewed and tested.
 * Mobile-first: three tabs, one thing at a time. */
import { useMemo, useState } from 'react';
import { Badge, Card, PageTitle, cx } from '../../components/ui';
import { decide } from '../../lib/rules/engine';
import {
  EVIDENCE_OPTIONS, GOAL_OPTIONS, GRADE_OPTIONS, READING_OPTIONS, STUDY_TIME_OPTIONS, TRAVEL_OPTIONS, type Option,
} from '../../lib/rules/options';
import { RULE_VERSION, STAGES } from '../../lib/rules/stages';
import type { CentreType, Grade, IntakeAnswers, StageKey } from '../../lib/rules/types';

const STAGE_EMOJI: Record<StageKey, string> = {
  literacy: '✍️', primary_eq: '📗', middle_eq: '📘', middle_cert: '📄', matric: '🎓', matric_prep: '🎓', inter: '🏅', skill: '🧵', job_ready: '💼',
};
const CENTRE_UR: Record<CentreType, string> = {
  literacy: 'خواندگی مرکز', nfe: 'غیر رسمی تعلیم', open_school: 'اوپن اسکول', school: 'اسکول', vocational: 'ہنر مرکز', nchd_office: 'NCHD دفتر',
};
type Tab = 'stages' | 'matrix' | 'test';
const TABS: [Tab, string][] = [['stages', '📚 مراحل'], ['matrix', '🧭 راستے'], ['test', '🧪 آزمائیں']];

function Chips<T extends string>({ opts, value, onChange }: { opts: Option<T>[]; value?: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opts.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx('min-h-10 rounded-full border px-3 text-sm', value === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-brand-200 bg-white text-brand-900')}
        >
          {o.emoji} {o.s ?? o.ur}
        </button>
      ))}
    </div>
  );
}

function Route({ a }: { a: IntakeAnswers }) {
  const o = decide(a);
  return (
    <span className="flex flex-wrap items-center gap-1">
      {o.recommended.stages.map((s, i) => (
        <span key={s.key + i} className="flex items-center gap-1">
          {i > 0 && <span className="text-ink/30">←</span>}
          <span className={cx('rounded-full px-2 text-sm leading-7', s.optional ? 'border border-dashed border-brand-300 text-ink/60' : 'bg-brand-50 text-brand-900')}>
            {STAGE_EMOJI[s.key]} {s.short_ur}
          </span>
        </span>
      ))}
      {o.one_year_matric_prep_allowed && <Badge tone="ok">1 سال</Badge>}
    </span>
  );
}

export default function Rules() {
  const [tab, setTab] = useState<Tab>('stages');
  const [grade, setGrade] = useState<Grade>('middle');
  const [t, setT] = useState<IntakeAnswers>({ last_grade: 'middle', evidence: 'yes', goal: 'matric', study_time: '3to6', reading: 'some', barriers: [] });
  const out = useMemo(() => decide(t), [t]);
  const set = (k: keyof IntakeAnswers) => (v: string) => setT({ ...t, [k]: v });

  return (
    <div className="space-y-4">
      <PageTitle sub={<>فیصلہ یہ قواعد کرتے ہیں، AI نہیں · ورژن <span className="ltr">{RULE_VERSION}</span></>}>⚖️ راستے کے قواعد</PageTitle>

      <div className="flex gap-1 rounded-2xl bg-white p-1 shadow-sm" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cx('min-h-11 flex-1 rounded-xl px-2 text-sm sm:text-base', tab === k ? 'bg-brand-700 text-white' : 'text-brand-900')}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'stages' && (
        <div className="grid gap-3 md:grid-cols-2">
          {Object.values(STAGES).map((s) => (
            <Card key={s.key} className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-2xl">{STAGE_EMOJI[s.key]}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg text-brand-900">{s.title_ur}</h2>
                  <div className="flex flex-wrap gap-1">
                    <Badge>⏱️ {s.months[0]} تا {s.months[1]} ماہ</Badge>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {s.centre_types.map((c) => <Badge key={c} tone="grey">{CENTRE_UR[c] ?? c}</Badge>)}
              </div>
              <details className="text-sm">
                <summary className="min-h-10 cursor-pointer text-brand-800">سنگ میل ({s.milestones_ur.length})</summary>
                <ul className="mt-1 list-disc space-y-1 pr-5 text-ink/80">{s.milestones_ur.map((m) => <li key={m}>{m}</li>)}</ul>
              </details>
            </Card>
          ))}
        </div>
      )}

      {tab === 'matrix' && (
        <Card className="space-y-3">
          <p className="text-sm text-ink/60">جماعت چنیں — ہر مقصد کے لیے تجویز کردہ راستہ (فرض: سند موجود، ہفتے میں 3–6 گھنٹے)</p>
          <Chips opts={GRADE_OPTIONS} value={grade} onChange={setGrade} />
          <ul className="divide-y divide-black/5">
            {GOAL_OPTIONS.map((g) => (
              <li key={g.value} className="space-y-1 py-3">
                <div className="text-brand-900">{g.emoji} {g.ur}</div>
                <Route a={{ last_grade: grade, goal: g.value, evidence: 'yes', study_time: '3to6' }} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink/50">«1 سال» = ایک سال میں میٹرک کی تیاری کی اجازت (صرف مڈل پاس + سند کے ساتھ)۔</p>
        </Card>
      )}

      {tab === 'test' && (
        <div className="space-y-3">
          <Card className="space-y-3">
            {([
              ['last_grade', 'جماعت', GRADE_OPTIONS], ['evidence', 'سند', EVIDENCE_OPTIONS], ['reading', 'پڑھنا', READING_OPTIONS],
              ['goal', 'مقصد', GOAL_OPTIONS], ['study_time', 'وقت', STUDY_TIME_OPTIONS], ['travel', 'سفر', TRAVEL_OPTIONS],
            ] as [keyof IntakeAnswers, string, Option<string>[]][]).map(([k, label, opts]) => (
              <div key={k} className="space-y-1">
                <div className="text-sm text-ink/60">{label}</div>
                <Chips opts={opts} value={t[k] as string | undefined} onChange={set(k)} />
              </div>
            ))}
          </Card>
          <Card tone="brand" className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-lg text-brand-900">{out.recommended.title_ur}</strong>
              <Badge tone="grey">{out.recommended.total_ur}</Badge>
              {out.confidence === 'low' && <Badge tone="warn">کم یقین</Badge>}
            </div>
            <Route a={t} />
            {out.alternative && <p className="text-sm">🔄 متبادل: {out.alternative.title_ur}</p>}
            {out.honest_notes_ur.map((n, i) => <p key={i} className="text-sm text-amber-900">⚠️ {n}</p>)}
            {out.low_confidence_reasons_ur.length > 0 && <p className="text-sm">کم یقین کی وجہ: {out.low_confidence_reasons_ur.join('، ')}</p>}
            <p className="text-sm">👉 اگلا قدم: {out.next_step_ur}</p>
          </Card>
        </div>
      )}
    </div>
  );
}
