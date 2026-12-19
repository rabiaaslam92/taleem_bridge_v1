import { describe, expect, it } from 'vitest';
import { STEPS } from '../src/lib/intakeSteps';
import { decide } from '../src/lib/rules/engine';
import { buildPlan } from '../src/lib/rules/plan';
import type { Evidence, Goal, Grade, IntakeAnswers, Reading } from '../src/lib/rules/types';

const keys = (a: IntakeAnswers) => decide(a).recommended.stages.map((s) => s.key);
const allText = (a: IntakeAnswers) => JSON.stringify(decide(a));

describe('rule engine — PRD scenarios', () => {
  it('Ayesha (primary, low reading, wants matric) → literacy → middle → matric (+ optional skill)', () => {
    const out = decide({ last_grade: 'primary', reading: 'low', goal: 'matric', evidence: 'no', study_time: '3to6' });
    expect(out.recommended.stages.filter((s) => !s.optional).map((s) => s.key)).toEqual(['literacy', 'middle_eq', 'matric']);
    expect(out.recommended.stages.find((s) => s.optional)?.key).toBe('skill');
    expect(out.one_year_matric_prep_allowed).toBe(false);
    expect(out.recommended.stages[0].duration_ur).toBe('3 سے 6 ماہ');
  });

  it('Zainab (grade 8 WITH evidence, matric) → one-year matric preparation with honest note', () => {
    const out = decide({ last_grade: 'middle', evidence: 'yes', reading: 'good', goal: 'matric', barriers: ['childcare'] });
    expect(keys({ last_grade: 'middle', evidence: 'yes', reading: 'good', goal: 'matric' })[0]).toBe('matric_prep');
    expect(out.one_year_matric_prep_allowed).toBe(true);
    expect(out.honest_notes_ur.join(' ')).toContain('ضمانت نہیں');
  });

  it('Sana (matric, wants skill) → skill path', () => {
    expect(keys({ last_grade: 'matric', goal: 'skill', reading: 'good' })).toEqual(['skill']);
    expect(keys({ last_grade: 'matric', goal: 'job', reading: 'good' })).toEqual(['skill', 'job_ready']);
  });

  it('never schooled → literacy first', () => {
    expect(keys({ last_grade: 'none', goal: 'literacy' })[0]).toBe('literacy');
    expect(keys({ last_grade: 'none', goal: 'matric' })).toEqual(['literacy', 'primary_eq', 'middle_eq', 'matric']);
  });

  it('grade 8, she says the certificate is lost → must get proof first, never one-year matric', () => {
    const out = decide({ last_grade: 'middle', evidence: 'no', goal: 'matric', reading: 'good' });
    expect(out.recommended.stages[0].key).toBe('middle_cert');
    expect(out.one_year_matric_prep_allowed).toBe(false);
    expect(out.next_step_ur).toContain('سرٹیفکیٹ');
  });

  it('grade 8 is trusted without asking for proof, and the plan mentions it only gently', () => {
    const out = decide({ last_grade: 'middle', goal: 'matric', reading: 'good' });
    expect(out.recommended.stages[0].key).toBe('matric_prep');
    expect(out.confidence).toBe('high');
    expect(out.honest_notes_ur.join(' ')).toContain('مانگ سکتا ہے');
    expect(STEPS.some((s) => s.key === 'evidence')).toBe(false);
  });

  it('missing answers → low confidence (facilitator review)', () => {
    const out = decide({});
    expect(out.confidence).toBe('low');
    expect(out.recommended.stages.length).toBeGreaterThan(0);
  });

  it('little study time stretches durations and says so', () => {
    const out = decide({ last_grade: 'primary', reading: 'low', goal: 'matric', study_time: 'lt3' });
    expect(out.recommended.stages[0].months).toEqual([5, 9]);
    expect(out.honest_notes_ur.join(' ')).toContain('کم وقت');
  });

  it('permission barrier → next step is talking to family', () => {
    expect(decide({ last_grade: 'primary', goal: 'literacy', barriers: ['permission'] }).next_step_ur).toContain('گھر والوں');
  });
});

describe('HONESTY RULE: one-year matric prep only after grade 8, never when she says she has no certificate', () => {
  const grades: Grade[] = ['none', 'some_primary', 'primary', 'middle', 'matric', 'inter'];
  const evidences: Evidence[] = ['yes', 'no', 'unsure'];
  const readings: Reading[] = ['low', 'some', 'good'];
  const goals: Goal[] = ['literacy', 'help_children', 'matric', 'skill', 'job', 'further'];

  for (const g of grades) for (const e of evidences) for (const r of readings) for (const goal of goals) {
    const a: IntakeAnswers = { last_grade: g, evidence: e, reading: r, goal };
    it(`${g}/${e}/${r}/${goal}`, () => {
      const out = decide(a);
      const hasPrep = out.recommended.stages.some((s) => s.key === 'matric_prep') || out.alternative?.stages.some((s) => s.key === 'matric_prep');
      if (hasPrep) {
        expect(g).toBe('middle');
        expect(e).not.toBe('no');
        expect(out.honest_notes_ur.join(' ')).toContain('ضمانت نہیں');
      }
      // no screen text may promise a guaranteed matric
      expect(allText(a)).not.toMatch(/ضمانت ہے|یقینی میٹرک|گارنٹی/);
      expect(out.honest_notes_ur.length).toBeGreaterThan(0);
    });
  }
});

describe('plan builder', () => {
  it('always 4 quarters, each with at least one milestone, ends with review', () => {
    for (const a of [
      { last_grade: 'none', goal: 'literacy' },
      { last_grade: 'middle', evidence: 'yes', goal: 'matric' },
      { last_grade: 'matric', goal: 'job' },
      {},
    ] as IntakeAnswers[]) {
      const p = buildPlan(decide(a));
      expect(p.quarters).toHaveLength(4);
      p.quarters.forEach((q) => expect(q.milestones.length).toBeGreaterThan(0));
      expect(p.quarters[3].milestones.at(-1)?.id).toBe('q4-review');
      expect(p.honest_note_ur.length).toBeGreaterThan(10);
    }
  });
});
