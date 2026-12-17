/* Rules viewer + tester. Rules are versioned in code (src/lib/rules) so every change is reviewed and tested. */
import { useMemo, useState } from 'react';
import { Badge, Card, Field, inputCls, PageTitle } from '../../components/ui';
import { decide } from '../../lib/rules/engine';
import { ENUMS, GOAL_OPTIONS, GRADE_OPTIONS, labelOf } from '../../lib/rules/options';
import { RULE_VERSION, STAGES } from '../../lib/rules/stages';
import type { Evidence, Goal, Grade, IntakeAnswers, StudyTime } from '../../lib/rules/types';

export default function Rules() {
  const [t, setT] = useState<IntakeAnswers>({ last_grade: 'middle', evidence: 'yes', goal: 'matric', study_time: '3to6', reading: 'some', barriers: [] } as IntakeAnswers);
  const out = useMemo(() => decide(t), [t]);
  const sel = (k: keyof IntakeAnswers, opts: readonly string[], label: string) => (
    <Field label={label}>
      <select className={`${inputCls} ltr`} value={(t[k] as string) ?? ''} onChange={(e) => setT({ ...t, [k]: e.target.value || undefined })}>
        <option value="">—</option>{opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Field>
  );

  return (
    <div className="space-y-4">
      <PageTitle sub={<>ورژن <span className="ltr">{RULE_VERSION}</span> — تبدیلی کوڈ میں (src/lib/rules) ہوتی ہے اور ٹیسٹ پاس ہونے کے بعد جاتی ہے۔ AI کبھی راستہ طے نہیں کرتا۔</>}>⚖️ راستے کے قواعد</PageTitle>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-brand-50 text-right"><tr><th className="p-2">مرحلہ</th><th className="p-2">مدت (ماہ)</th><th className="p-2">مرکز کی قسم</th><th className="p-2">سنگ میل</th></tr></thead>
          <tbody>
            {Object.values(STAGES).map((s) => (
              <tr key={s.key} className="border-t border-black/5 align-top">
                <td className="p-2">{s.title_ur}<div className="ltr text-xs text-ink/50">{s.key}</div></td>
                <td className="p-2"><span className="ltr">{s.months[0]}–{s.months[1]}</span></td>
                <td className="p-2 ltr text-xs">{s.centre_types.join(', ')}</td>
                <td className="p-2 text-xs">{s.milestones_ur.join(' · ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg text-brand-900">جماعت × مقصد — تجویز کردہ راستہ</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr><th className="p-1" />{GOAL_OPTIONS.map((g) => <th key={g.value} className="p-1">{g.emoji} {g.ur}</th>)}</tr></thead>
            <tbody>
              {GRADE_OPTIONS.map((gr) => (
                <tr key={gr.value} className="border-t border-black/5 align-top">
                  <th className="p-1 text-right">{gr.ur}</th>
                  {GOAL_OPTIONS.map((go) => {
                    const o = decide({ last_grade: gr.value as Grade, goal: go.value as Goal, evidence: 'yes' as Evidence, study_time: '3to6' as StudyTime } as IntakeAnswers);
                    return <td key={go.value} className="p-1">{o.recommended.stages.map((s) => s.short_ur).join(' ← ')}{o.one_year_matric_prep_allowed && <> <Badge tone="ok">1 سال</Badge></>}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink/50">فرض: سند موجود، ہفتے میں 4–6 گھنٹے۔ "1 سال" = ایک سالہ میٹرک تیاری کی اجازت (صرف مڈل + سند)۔</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg text-brand-900">🧪 ٹیسٹر</h2>
        <div className="grid gap-2 md:grid-cols-3">
          {sel('last_grade', ENUMS.last_grade, 'جماعت')}
          {sel('evidence', ENUMS.evidence, 'سند')}
          {sel('reading', ENUMS.reading, 'پڑھنا')}
          {sel('goal', ENUMS.goal, 'مقصد')}
          {sel('study_time', ENUMS.study_time, 'وقت')}
          {sel('travel', ENUMS.travel, 'سفر')}
        </div>
        <div className="rounded-2xl bg-brand-50 p-3">
          <div><strong>{out.recommended.title_ur}</strong> — {out.recommended.total_ur} {out.confidence === 'low' && <Badge tone="warn">کم یقین</Badge>}</div>
          <ol className="list-decimal pr-5">{out.recommended.stages.map((s) => <li key={s.key}>{s.title_ur} ({s.duration_ur}){s.optional ? ' — اختیاری' : ''}</li>)}</ol>
          {out.alternative && <div className="text-sm">متبادل: {out.alternative.title_ur}</div>}
          {out.honest_notes_ur.map((n, i) => <p key={i} className="text-sm text-amber-900">⚠️ {n}</p>)}
          {out.low_confidence_reasons_ur.length > 0 && <p className="text-sm">کم یقین کی وجہ: {out.low_confidence_reasons_ur.join('، ')}</p>}
          <p className="text-sm">اگلا قدم: {out.next_step_ur}</p>
          <p className="text-xs text-ink/50">جماعت: {labelOf(GRADE_OPTIONS, t.last_grade)}</p>
        </div>
      </Card>
    </div>
  );
}
