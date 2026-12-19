/* Rule-based pathway engine (PRD §5.3). Deterministic, transparent, testable.
 * The AI NEVER decides a pathway; it may only explain the output of `decide()`. */
import { RULE_VERSION, STAGES } from './stages.js';
import type {
  CentreType, Grade, IntakeAnswers, Pathway, PathwayStage, RuleOutput, StageKey,
} from './types.js';

/** The general first step; the plan page swaps it for the actual centre's name. */
export const CALL_CENTRE_STEP = 'اس ہفتے: "قریبی مراکز" میں سے ایک مرکز کو فون کریں، یا فیسلیٹیٹر سے مدد لیں۔';

const GRADE_RANK: Record<Grade, number> = { none: 0, some_primary: 1, primary: 2, middle: 3, matric: 4, inter: 5 };

const GRADE_WHY: Record<Grade, string> = {
  none: 'آپ نے بتایا کہ آپ کبھی اسکول نہیں جا سکیں۔ کوئی بات نہیں، شروعات یہیں سے ہوتی ہے۔',
  some_primary: 'آپ نے پہلی سے چوتھی جماعت تک پڑھا ہے۔',
  primary: 'آپ نے پرائمری تک پڑھا ہے۔',
  middle: 'آپ نے مڈل (آٹھویں) تک پڑھا ہے۔',
  matric: 'آپ میٹرک پاس ہیں۔',
  inter: 'آپ انٹر یا اس سے زیادہ پڑھی ہوئی ہیں۔',
};

function stretch(months: [number, number], slow: boolean): [number, number] {
  return slow ? [Math.ceil(months[0] * 1.5), Math.ceil(months[1] * 1.5)] : months;
}

export function monthsUr([a, b]: [number, number]): string {
  return a === b ? `تقریباً ${a} ماہ` : `${a} سے ${b} ماہ`;
}

function stage(key: StageKey, slow: boolean, optional = false): PathwayStage {
  const s = STAGES[key];
  const months = stretch(s.months, slow);
  return {
    key, optional, months,
    title_ur: s.title_ur, short_ur: s.short_ur, description_ur: s.description_ur,
    duration_ur: monthsUr(months),
  };
}

function pathway(key: string, title_ur: string, stages: PathwayStage[]): Pathway {
  const main = stages.filter((s) => !s.optional);
  const min = main.reduce((n, s) => n + s.months[0], 0);
  const max = main.reduce((n, s) => n + s.months[1], 0);
  return { key, title_ur, stages, total_ur: `کل اندازاً ${monthsUr([min, max])}` };
}

/** Academic ladder from the learner's current level. */
function academicLadder(grade: Grade, reading: string, evidence: string): StageKey[] {
  switch (grade) {
    case 'none':
    case 'some_primary':
      return ['literacy', 'primary_eq', 'middle_eq', 'matric'];
    case 'primary':
      return reading === 'good' ? ['middle_eq', 'matric'] : ['literacy', 'middle_eq', 'matric'];
    case 'middle':
      // she is trusted; only when she says herself that she has no certificate do we help her get one first
      if (evidence === 'no') return ['middle_cert', 'matric'];
      return reading === 'low' ? ['literacy', 'matric_prep'] : ['matric_prep'];
    case 'matric':
      return ['inter'];
    case 'inter':
      return [];
  }
}

export function decide(a: IntakeAnswers): RuleOutput {
  const lowReasons: string[] = [];
  if (!a.last_grade) lowReasons.push('تعلیم کا درجہ معلوم نہیں ہوا');
  if (!a.goal) lowReasons.push('مقصد معلوم نہیں ہوا');

  const grade: Grade = a.last_grade ?? 'none';
  const rank = GRADE_RANK[grade];
  const reading = a.reading ?? (rank <= 1 ? 'low' : rank === 2 ? 'some' : 'good');
  const evidence = a.evidence ?? 'unsure';
  const goal = a.goal ?? (rank <= 2 ? 'literacy' : 'matric');
  const barriers = (a.barriers ?? []).filter((b) => b !== 'none');
  const slow = a.study_time === 'lt3';

  if (rank >= 3 && reading === 'low') lowReasons.push('تعلیم کا درجہ اور پڑھنے کی مشکل آپس میں میل نہیں کھاتے');

  const why: string[] = [GRADE_WHY[grade]];
  if (reading === 'low' && rank <= 2) why.push('پڑھنے لکھنے میں ابھی مشکل ہوتی ہے، اس لیے پہلے مختصر خواندگی کورس سب سے آسان قدم ہے۔');
  if (reading === 'good' && grade === 'primary') why.push('آپ آسانی سے پڑھ لیتی ہیں، اس لیے آپ براہ راست مڈل برابری شروع کر سکتی ہیں۔');

  const ladder = academicLadder(grade, reading, evidence);
  const oneYearAllowed = grade === 'middle' && evidence !== 'no';
  const wantsSkill = goal === 'skill' || goal === 'job';
  const canTakeParallelSkill = !slow && rank >= 1;

  let recommended: Pathway;
  let alternative: Pathway | null = null;

  const academic = (opt: boolean) => {
    const st = ladder.map((k) => stage(k, slow));
    if (opt && canTakeParallelSkill && !ladder.includes('skill')) st.push(stage('skill', slow, true));
    return pathway('academic', 'تعلیمی راستہ (میٹرک کی طرف)', st);
  };

  if (wantsSkill) {
    why.push(goal === 'job' ? 'آپ کا مقصد کمائی یا نوکری ہے۔' : 'آپ ہنر سیکھنا چاہتی ہیں۔');
    const st: PathwayStage[] = [];
    if (reading === 'low' || rank <= 1) {
      st.push(stage('literacy', slow));
      why.push('زیادہ تر ہنر کورسز میں تھوڑا پڑھنا لکھنا ضروری ہوتا ہے، اس لیے ساتھ ساتھ خواندگی بھی۔');
    }
    st.push(stage('skill', slow));
    if (goal === 'job') st.push(stage('job_ready', slow));
    recommended = pathway('skill', 'ہنر اور روزگار کا راستہ', st);
    alternative = ladder.length ? academic(false) : null;
  } else if (rank >= 4) {
    // matric or inter already
    if (goal === 'further' || goal === 'matric') {
      why.push('آپ آگے پڑھنا چاہتی ہیں۔');
      recommended = ladder.length
        ? pathway('further', 'آگے کی تعلیم کا راستہ', [...ladder.map((k) => stage(k, slow)), ...(canTakeParallelSkill ? [stage('skill', slow, true)] : [])])
        : pathway('skill', 'ہنر اور روزگار کا راستہ', [stage('skill', slow), stage('job_ready', slow)]);
    } else {
      recommended = pathway('skill', 'ہنر اور روزگار کا راستہ', [stage('skill', slow), stage('job_ready', slow)]);
    }
    alternative =
      recommended.key === 'skill'
        ? (ladder.length ? academic(false) : null)
        : pathway('skill', 'ہنر اور روزگار کا راستہ', [stage('skill', slow), stage('job_ready', slow)]);
  } else if (goal === 'literacy' || goal === 'help_children') {
    why.push(goal === 'help_children' ? 'آپ اپنے بچوں کی پڑھائی میں مدد کرنا چاہتی ہیں۔ یہ بہت اچھا مقصد ہے۔' : 'آپ پڑھنا لکھنا سیکھنا چاہتی ہیں۔');
    if (ladder[0] === 'literacy') {
      recommended = pathway('literacy', 'پڑھنا لکھنا سیکھنے کا راستہ', [stage('literacy', slow), ...(canTakeParallelSkill ? [stage('skill', slow, true)] : [])]);
      alternative = academic(false);
    } else {
      recommended = academic(true);
      alternative = pathway('skill', 'ہنر اور روزگار کا راستہ', [stage('skill', slow)]);
    }
  } else {
    // matric / further for learners below matric
    why.push(goal === 'matric' ? 'آپ کا مقصد میٹرک ہے۔' : 'آپ آگے پڑھنا چاہتی ہیں۔');
    if (oneYearAllowed) why.push('آپ آٹھویں تک پڑھ چکی ہیں، اس لیے ایک سالہ میٹرک تیاری ممکن ہے۔');
    else if (grade === 'middle') why.push('میٹرک داخلے کے لیے پہلے آٹھویں جماعت کا ثبوت چاہیے۔');
    recommended = academic(true);
    alternative = pathway('skill', 'ہنر اور روزگار کا راستہ', [
      ...(reading === 'low' || rank <= 1 ? [stage('literacy', slow)] : []),
      stage('skill', slow),
    ]);
  }

  // ---------- honesty (PRD honesty rule) ----------
  const honest: string[] = [
    'یہ مدت ایک اندازہ ہے۔ اصل وقت آپ کی پڑھائی، مرکز اور بورڈ کے قواعد پر منحصر ہے۔ ہم داخلے یا سرٹیفکیٹ کی ضمانت نہیں دیتے۔',
  ];
  const showsMatric = recommended.stages.some((s) => s.key === 'matric' || s.key === 'matric_prep');
  if (oneYearAllowed && showsMatric) {
    honest.push('یہ ایک سال کی میٹرک "تیاری" کا پلان ہے، میٹرک پاس کرنے کی ضمانت نہیں۔ داخلے اور امتحان کی تاریخیں ادارے یا بورڈ طے کرتے ہیں۔');
    if (evidence !== 'yes') honest.push('داخلے کے وقت ادارہ آٹھویں کی سند مانگ سکتا ہے۔ نہ ہو تو پرانے اسکول سے پوچھ لیں۔');
  } else if (goal === 'matric' || showsMatric) {
    honest.push('ایک سال میں میٹرک کا وعدہ کرنا درست نہیں۔ آٹھویں جماعت کے ثبوت کے بغیر میٹرک تک پہنچنے میں زیادہ وقت لگتا ہے، اور ہم آپ کو سچا راستہ بتا رہے ہیں۔');
  }
  if (slow) honest.push('ہفتے میں کم وقت کی وجہ سے ہر مرحلے کی مدت کچھ لمبی دکھائی گئی ہے۔');

  // ---------- practical notes ----------
  const documents = ['شناختی کارڈ (CNIC) کی کاپی'];
  if (rank >= 2) documents.push('پرانا اسکول سرٹیفکیٹ یا رزلٹ کارڈ (اگر ہو)');
  if (showsMatric || recommended.stages.some((s) => s.key === 'inter')) documents.push('تصاویر اور داخلہ فارم (ادارے سے پوچھ کر)');

  const cost_note_ur = barriers.includes('cost')
    ? 'آپ نے خرچ کی فکر بتائی، اس لیے مفت یا کم فیس والے مراکز پہلے دکھائے جائیں گے۔ فیس ہمیشہ مرکز سے تصدیق کریں۔'
    : 'فیس ہر مرکز میں مختلف ہو سکتی ہے۔ داخلے سے پہلے مرکز سے پوچھ لیں۔';

  const travel_note_ur =
    a.travel === 'home'
      ? 'گھر سے سیکھنے کے لیے "ابھی سیکھیں" میں NCHD کے ویڈیو اسباق دیکھیں، اور NCHD دفتر سے "ہر ایک، ایک کو پڑھائے" (EOTO) پروگرام کے بارے میں پوچھیں۔'
      : a.travel === 'walk'
        ? 'پیدل فاصلے والے مراکز پہلے دکھائے جائیں گے۔'
        : 'آپ کے ضلع کے مراکز دکھائے جائیں گے۔ کرایہ اور وقت پہلے سے سوچ لیں۔';

  const study_note_ur =
    a.study_time === 'lt3'
      ? 'روزانہ صرف 20 سے 30 منٹ بھی بہت فائدہ دیتے ہیں۔'
      : a.study_time === 'gt10'
        ? 'آپ کے پاس اچھا وقت ہے، آپ تیزی سے آگے بڑھ سکتی ہیں۔'
        : 'ہر دن تھوڑا تھوڑا وقت مقرر کریں، باقاعدگی سب سے اہم ہے۔';

  const tipsMap: Record<string, string> = {
    cost: 'مفت سرکاری خواندگی اور غیر رسمی مراکز کے بارے میں NCHD دفتر سے پوچھیں۔',
    childcare: 'ایسے مرکز یا وقت کا انتخاب کریں جب بچے اسکول میں ہوں، یا گھر سے ویڈیو اسباق سے شروع کریں۔',
    transport: 'قریب ترین مرکز چنیں، یا محلے کی دوسری خواتین کے ساتھ مل کر جائیں۔',
    safety: 'صرف خواتین والے مراکز کو ترجیح دیں، اور دن کے وقت جائیں۔',
    permission: 'اپنا پلان پرنٹ کر کے گھر والوں کو دکھائیں۔ فیسلیٹیٹر بھی بات کرنے میں مدد کر سکتی ہے۔',
    time: 'روزانہ ایک چھوٹا وقت مقرر کریں، جیسے صبح کے کام کے بعد 20 منٹ۔',
  };
  const barrier_tips_ur = barriers.map((b) => tipsMap[b]).filter(Boolean);

  // ---------- one practical next step ----------
  let next_step_ur: string;
  if (barriers.includes('permission')) next_step_ur = 'اس ہفتے: گھر والوں کو اپنا پلان دکھائیں اور ان سے بات کریں۔ چاہیں تو فیسلیٹیٹر مدد کر سکتی ہے۔';
  else if (recommended.stages[0]?.key === 'middle_cert') next_step_ur = 'اس ہفتے: اپنے پرانے اسکول سے آٹھویں کا سرٹیفکیٹ یا رزلٹ کارڈ مانگیں۔';
  else if (a.travel === 'home') next_step_ur = 'اس ہفتے: "ابھی سیکھیں" میں پہلا ویڈیو سبق دیکھیں، اور NCHD دفتر کو فون کر کے گھر کے قریب سیکھنے کا پوچھیں۔';
  else next_step_ur = CALL_CENTRE_STEP;

  // ---------- which centres to show first ----------
  const types: CentreType[] = [];
  for (const s of recommended.stages) for (const t of STAGES[s.key].centre_types) if (!types.includes(t)) types.push(t);
  if (!types.includes('nchd_office')) types.push('nchd_office');

  return {
    rule_version: RULE_VERSION,
    recommended,
    alternative,
    why_ur: why,
    honest_notes_ur: honest,
    documents_ur: documents,
    cost_note_ur,
    travel_note_ur,
    study_note_ur,
    barrier_tips_ur,
    next_step_ur,
    one_year_matric_prep_allowed: oneYearAllowed,
    confidence: lowReasons.length ? 'low' : 'high',
    low_confidence_reasons_ur: lowReasons,
    centre_types_priority: types,
  };
}
