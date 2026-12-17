/* One-year plan builder (PRD §5.4) — approved templates only.
 * Spreads each stage's milestones over the months it covers, then groups them by quarter. */
import { STAGES } from './stages.js';
import type { Plan, PlanMilestone, PlanQuarter, RuleOutput } from './types.js';

const Q_MONTHS = ['مہینہ 1 سے 3', 'مہینہ 4 سے 6', 'مہینہ 7 سے 9', 'مہینہ 10 سے 12'];

export function newId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function buildPlan(out: RuleOutput, opts: { pathwayId?: string; id?: string } = {}): Plan {
  const buckets: { text: string; optional?: boolean; stage: string }[][] = [[], [], [], []];
  const stagesInQ: Set<string>[] = [new Set(), new Set(), new Set(), new Set()];

  let month = 1;
  for (const st of out.recommended.stages.filter((s) => !s.optional)) {
    if (month > 12) break;
    const len = Math.round((st.months[0] + st.months[1]) / 2);
    const ms = STAGES[st.key].milestones_ur;
    ms.forEach((text, i) => {
      const m = month + Math.floor((i * len) / ms.length);
      if (m <= 12) {
        const q = Math.floor((m - 1) / 3);
        buckets[q].push({ text, stage: st.short_ur });
      }
    });
    for (let m = month; m < month + len && m <= 12; m++) stagesInQ[Math.floor((m - 1) / 3)].add(st.short_ur);
    month += len;
  }

  // optional parallel stage (e.g. skill course) — Q2 / Q3
  const opt = out.recommended.stages.find((s) => s.optional);
  if (opt) {
    const ms = STAGES[opt.key].milestones_ur;
    buckets[1].push({ text: `${ms[0]} (اختیاری)`, optional: true, stage: opt.short_ur });
    if (ms[1]) buckets[2].push({ text: `${ms[1]} (اختیاری)`, optional: true, stage: opt.short_ur });
  }

  const quarters: PlanQuarter[] = buckets.map((items, i) => {
    const stagesTxt = [...stagesInQ[i]].join(' + ') || 'پڑھائی جاری';
    const milestones: PlanMilestone[] = items.map((it, j) => ({ id: `q${i + 1}-${j + 1}`, text_ur: it.text, optional: it.optional }));
    if (!milestones.some((m) => !m.optional)) {
      milestones.unshift({ id: `q${i + 1}-c`, text_ur: `${stagesTxt}: پڑھائی باقاعدگی سے جاری رکھنا` });
    }
    if (i === 3) milestones.push({ id: 'q4-review', text_ur: 'سال کے آخر میں فیسلیٹیٹر کے ساتھ اگلے سال کا پلان بنانا' });
    return { q: (i + 1) as 1 | 2 | 3 | 4, title_ur: stagesTxt, months_ur: Q_MONTHS[i], milestones };
  });

  return {
    id: opts.id ?? newId(),
    pathway_id: opts.pathwayId,
    created_at: new Date().toISOString(),
    quarters,
    weekly_step_ur: out.next_step_ur,
    tips_ur: out.barrier_tips_ur,
    honest_note_ur: out.honest_notes_ur.join(' '),
    status: 'draft',
    progress: {},
  };
}
