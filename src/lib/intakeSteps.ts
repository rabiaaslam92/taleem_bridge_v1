/* The 9 intake questions (PRD §5.2). Every question says WHY we ask (PRD §9 "explain why each item is needed"). */
import type { IntakeAnswers } from './rules/types';

export type StepKey = 'last_grade' | 'evidence' | 'reading' | 'location' | 'study_time' | 'goal' | 'barriers' | 'contact' | 'consent';

export interface StepDef {
  key: StepKey;
  q_ur: string;
  /** 2–4 word title shown on screen; q_ur (full question) is what 🔊 reads */
  title_ur: string;
  why_ur: string;
  show?: (a: IntakeAnswers) => boolean;
  done: (a: IntakeAnswers) => boolean;
}

const GRADE_RANK: Record<string, number> = { none: 0, some_primary: 1, primary: 2, middle: 3, matric: 4, inter: 5 };

export const STEPS: StepDef[] = [
  {
    key: 'last_grade',
    title_ur: 'کتنا پڑھا ہے؟',
    q_ur: 'آپ نے آخری کون سی جماعت پڑھی؟',
    why_ur: 'اس سے ہم آپ کے لیے صحیح شروعات چن سکیں گے۔',
    done: (a) => !!a.last_grade,
  },
  {
    key: 'evidence',
    title_ur: 'سرٹیفکیٹ ہے؟',
    q_ur: 'کیا آپ کے پاس اس جماعت کا سرٹیفکیٹ یا رزلٹ کارڈ ہے؟',
    why_ur: 'آگے داخلے کے لیے اکثر پچھلی جماعت کا ثبوت مانگا جاتا ہے۔',
    show: (a) => (GRADE_RANK[a.last_grade ?? ''] ?? 0) >= 2,
    done: (a) => !!a.evidence,
  },
  {
    key: 'reading',
    title_ur: 'پڑھنا لکھنا کیسا ہے؟',
    q_ur: 'آپ کو پڑھنا لکھنا کیسا لگتا ہے؟',
    why_ur: 'یہ امتحان نہیں ہے۔ اس سے ہم آسان یا تیز راستہ چن سکتے ہیں۔',
    done: (a) => !!a.reading,
  },
  {
    key: 'location',
    title_ur: 'آپ کہاں رہتی ہیں؟',
    q_ur: 'آپ کہاں رہتی ہیں، اور کتنی دور جا سکتی ہیں؟',
    why_ur: 'صرف آپ کے قریب کے مراکز دکھانے کے لیے۔ ہم آپ کا مقام (GPS) نہیں لیتے۔',
    done: (a) => !!a.district && !!a.travel,
  },
  {
    key: 'study_time',
    title_ur: 'ہفتے میں کتنا وقت؟',
    q_ur: 'آپ ہفتے میں پڑھائی کے لیے کتنا وقت نکال سکتی ہیں؟',
    why_ur: 'اس سے پلان کی مدت آپ کے حساب سے بنتی ہے۔',
    done: (a) => !!a.study_time,
  },
  {
    key: 'goal',
    title_ur: 'کیا سیکھنا ہے؟',
    q_ur: 'آپ کا سب سے بڑا مقصد کیا ہے؟',
    why_ur: 'آپ کا راستہ آپ کے اپنے مقصد کے مطابق بنے گا۔',
    done: (a) => !!a.goal,
  },
  {
    key: 'barriers',
    title_ur: 'کیا مشکل ہے؟',
    q_ur: 'پڑھائی میں کیا مشکلات ہیں؟ ایک سے زیادہ چن سکتی ہیں۔',
    why_ur: 'تاکہ ہم ایسے مراکز اور مشورے دکھائیں جو آپ کی مشکل آسان کریں۔',
    done: (a) => !!a.barriers?.length,
  },
  {
    key: 'contact',
    title_ur: 'رابطہ کیسے کریں؟',
    q_ur: 'آپ سے کیسے اور کس وقت رابطہ کرنا محفوظ ہے؟',
    why_ur: 'آپ کی حفاظت کے لیے، رابطہ صرف آپ کے بتائے ہوئے طریقے اور وقت پر ہوگا۔',
    done: (a) => !!a.contact_method,
  },
  {
    key: 'consent',
    title_ur: 'مرکز سے جوڑیں؟',
    q_ur: 'کیا آپ چاہتی ہیں کہ ہم آپ کو مرکز سے جوڑیں اور بعد میں حال پوچھیں؟',
    why_ur: 'یہ مکمل طور پر آپ کی مرضی ہے۔ "نہیں" کہنے پر بھی آپ کا پلان بنے گا۔',
    done: (a) => a.consent_referral !== undefined,
  },
];

export const stepByKey = (k: string) => STEPS.find((s) => s.key === k);

/** Steps to show: either all, or (after free speech) only what is still missing + consent. */
export function stepQueue(a: IntakeAnswers, onlyMissing: boolean): StepKey[] {
  return STEPS.filter((s) => (s.show ? s.show(a) : true))
    .filter((s) => !onlyMissing || !s.done(a) || s.key === 'consent')
    .map((s) => s.key);
}
