import {
  BookOpen, Check, Clock, Construction, FileCheck, GraduationCap, HeartHandshake, ListChecks, MapPin, PenLine, Phone, RotateCcw,
  type LucideIcon,
} from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { More, Row, Screen } from '../../components/Screen';
import { Button } from '../../components/ui';
import { districtByKey } from '../../data/areas';
import { STEPS, type StepKey } from '../../lib/intakeSteps';
import { computePathway } from '../../lib/learner';
import {
  BARRIER_OPTIONS, CONTACT_OPTIONS, EVIDENCE_OPTIONS, GOAL_OPTIONS, GRADE_OPTIONS, READING_OPTIONS,
  SAFE_TIME_OPTIONS, STUDY_TIME_OPTIONS, TRAVEL_OPTIONS, labelOf,
} from '../../lib/rules/options';
import type { IntakeAnswers } from '../../lib/rules/types';
import { useApp } from '../../store/app';

export function answerText(k: StepKey, a: IntakeAnswers): string {
  switch (k) {
    case 'last_grade': return labelOf(GRADE_OPTIONS, a.last_grade);
    case 'evidence': return labelOf(EVIDENCE_OPTIONS, a.evidence);
    case 'reading': return labelOf(READING_OPTIONS, a.reading);
    case 'location': return [a.area_text, districtByKey(a.district)?.ur, labelOf(TRAVEL_OPTIONS, a.travel)].filter(Boolean).join('، ');
    case 'study_time': return labelOf(STUDY_TIME_OPTIONS, a.study_time);
    case 'goal': return labelOf(GOAL_OPTIONS, a.goal);
    case 'barriers': return (a.barriers ?? []).map((b) => labelOf(BARRIER_OPTIONS, b)).join('، ');
    case 'contact': return [labelOf(CONTACT_OPTIONS, a.contact_method), labelOf(SAFE_TIME_OPTIONS, a.safe_time)].filter(Boolean).join('، ');
    case 'consent':
      if (a.consent_referral === undefined) return '';
      return `${a.consent_referral ? 'مرکز سے جوڑیں' : 'ابھی مرکز سے نہ جوڑیں'}، ${a.consent_followup ? 'بعد میں حال پوچھیں' : 'حال نہ پوچھیں'}`;
  }
}

const STEP_LABEL: Record<StepKey, string> = {
  last_grade: '📚 تعلیم', evidence: '📄 ثبوت', reading: '✍️ پڑھنا لکھنا', location: '📍 علاقہ', study_time: '⏰ وقت',
  goal: '🎯 مقصد', barriers: '🚧 مشکلات', contact: '📞 رابطہ', consent: '🤝 اجازت',
};

export function AnswerChips({ answers }: { answers: IntakeAnswers }) {
  const items = STEPS.filter((s) => s.key !== 'consent' && s.done(answers));
  if (!items.length) return <p className="text-ink/60">ابھی کچھ واضح نہیں ہوا — اگلے سوالوں میں تصویریں چن لیں۔</p>;
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {items.map((s) => (
        <span key={s.key} className="rounded-full bg-brand-50 px-3 text-base leading-10">
          {STEP_LABEL[s.key].split(' ')[0]} {shortText(s.key, answers)}
        </span>
      ))}
    </div>
  );
}

/** Short version for the on-screen rows (full labels are still spoken). */
function shortText(k: StepKey, a: IntakeAnswers): string {
  const sh = <T extends string>(opts: { value: T; ur: string; s?: string }[], v?: T | null) => {
    const o = opts.find((x) => x.value === v);
    return o ? (o.s ?? o.ur) : '';
  };
  switch (k) {
    case 'last_grade': return sh(GRADE_OPTIONS, a.last_grade);
    case 'evidence': return sh(EVIDENCE_OPTIONS, a.evidence);
    case 'reading': return sh(READING_OPTIONS, a.reading);
    case 'location': return [a.area_text, districtByKey(a.district)?.ur, sh(TRAVEL_OPTIONS, a.travel)].filter(Boolean).join('، ');
    case 'study_time': return sh(STUDY_TIME_OPTIONS, a.study_time);
    case 'goal': return sh(GOAL_OPTIONS, a.goal);
    case 'barriers': return (a.barriers ?? []).map((b) => sh(BARRIER_OPTIONS, b)).join('، ');
    case 'contact': return [sh(CONTACT_OPTIONS, a.contact_method), sh(SAFE_TIME_OPTIONS, a.safe_time)].filter(Boolean).join('، ');
    case 'consent': return answerText(k, a);
  }
}

const ICON: Record<StepKey, LucideIcon> = {
  last_grade: BookOpen, evidence: FileCheck, reading: PenLine, location: MapPin, study_time: Clock,
  goal: GraduationCap, barriers: Construction, contact: Phone, consent: HeartHandshake,
};
const MAIN: StepKey[] = ['last_grade', 'location', 'goal'];

export default function Summary() {
  const nav = useNavigate();
  const { answers, storySummary, consent } = useApp();
  if (!consent?.data_use) return <Navigate to="/consent" replace />;
  const rows = STEPS.filter((s) => (s.show ? s.show(answers) : true));
  const speech = `آپ نے بتایا: ${rows.map((s) => answerText(s.key, answers)).filter(Boolean).join('۔ ')}۔ اگر یہ درست ہے تو "ہاں، درست ہیں" دبائیں۔`;

  const confirm = () => {
    computePathway();
    nav('/pathway');
  };
  const row = (k: StepKey) => (
    <Row key={k} icon={ICON[k]} label={STEP_LABEL[k].replace(/^\S+\s/, '')} to={`/intake/${k}?back=summary`}>
      {shortText(k, answers) || <span className="text-ink/40">نہیں بتایا</span>}
    </Row>
  );

  return (
    <Screen icon={ListChecks} title="آپ کے جواب درست ہیں؟" say={speech} back>
      {storySummary && <p className="rounded-2xl bg-brand-50 p-3 text-center">🗣️ {storySummary}</p>}
      <div className="space-y-2">
        {rows.filter((r) => MAIN.includes(r.key)).map((r) => row(r.key))}
        <More title="باقی جواب دیکھیں">
          <div className="space-y-2">{rows.filter((r) => !MAIN.includes(r.key)).map((r) => row(r.key))}</div>
        </More>
      </div>
      <div className="grid gap-3">
        <Button className="w-full text-xl" onClick={confirm} icon={<Check className="size-6" />}>ہاں، درست ہیں</Button>
        <Button variant="secondary" className="w-full" onClick={() => nav('/intake/last_grade')} icon={<RotateCcw className="size-5" />}>جواب بدلیں</Button>
      </div>
    </Screen>
  );
}
