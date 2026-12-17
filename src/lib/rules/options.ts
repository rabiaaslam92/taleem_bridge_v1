/* Intake question options: value + simple Urdu label + picture (emoji keeps it light on data).
 * Also used by /api/ai/intake to validate AI-extracted values (AI can never invent an option). */
import type {
  Barrier, ContactMethod, Evidence, Goal, Grade, Reading, SafeTime, StudyTime, Travel,
} from './types.js';

/** `ur` = full label (spoken, summaries, AI validation); `s` = 1–3 word label shown on picture tiles. */
export interface Option<T extends string> { value: T; ur: string; s?: string; emoji: string; hint_ur?: string }

export const GRADE_OPTIONS: Option<Grade>[] = [
  { value: 'none', ur: 'کبھی اسکول نہیں گئی', s: 'کبھی نہیں', emoji: '🌱' },
  { value: 'some_primary', ur: 'پہلی سے چوتھی جماعت تک', s: 'جماعت 1 تا 4', emoji: '✏️' },
  { value: 'primary', ur: 'پرائمری (5 جماعت) یا 6–7 جماعت', s: 'جماعت 5 تا 7', emoji: '📗' },
  { value: 'middle', ur: 'مڈل (8 جماعت) یا 9 جماعت', s: 'جماعت 8 یا 9', emoji: '📘' },
  { value: 'matric', ur: 'میٹرک (10 جماعت)', s: 'میٹرک', emoji: '🎓' },
  { value: 'inter', ur: 'انٹر یا اس سے زیادہ', s: 'انٹر یا زیادہ', emoji: '🏅' },
];

export const EVIDENCE_OPTIONS: Option<Evidence>[] = [
  { value: 'yes', ur: 'ہاں، سرٹیفکیٹ یا رزلٹ کارڈ ہے', s: 'ہاں', emoji: '📄' },
  { value: 'no', ur: 'نہیں ہے', s: 'نہیں', emoji: '❌' },
  { value: 'unsure', ur: 'معلوم نہیں / ڈھونڈنا پڑے گا', s: 'پتا نہیں', emoji: '🤔' },
];

export const READING_OPTIONS: Option<Reading>[] = [
  { value: 'low', ur: 'پڑھنے لکھنے میں مشکل ہوتی ہے', s: 'مشکل ہے', emoji: '😟' },
  { value: 'some', ur: 'تھوڑا تھوڑا پڑھ لیتی ہوں', s: 'تھوڑا', emoji: '🙂' },
  { value: 'good', ur: 'آسانی سے پڑھ لکھ لیتی ہوں', s: 'آسانی سے', emoji: '😄' },
];

export const TRAVEL_OPTIONS: Option<Travel>[] = [
  { value: 'home', ur: 'گھر سے باہر جانا مشکل ہے', s: 'گھر سے', emoji: '🏠' },
  { value: 'walk', ur: 'پیدل قریب جا سکتی ہوں', s: 'پیدل', emoji: '🚶‍♀️' },
  { value: 'rickshaw', ur: 'رکشہ / چنگچی سے', s: 'رکشہ', emoji: '🛺' },
  { value: 'bus', ur: 'بس / ویگن سے دور بھی', s: 'بس / ویگن', emoji: '🚌' },
];

export const STUDY_TIME_OPTIONS: Option<StudyTime>[] = [
  { value: 'lt3', ur: 'ہفتے میں 3 گھنٹے سے کم', s: '3 گھنٹے سے کم', emoji: '⏳' },
  { value: '3to6', ur: 'ہفتے میں 3 سے 6 گھنٹے', s: '3 تا 6 گھنٹے', emoji: '🕒' },
  { value: '6to10', ur: 'ہفتے میں 6 سے 10 گھنٹے', s: '6 تا 10 گھنٹے', emoji: '🕕' },
  { value: 'gt10', ur: 'ہفتے میں 10 گھنٹے سے زیادہ', s: '10 گھنٹے سے زیادہ', emoji: '🕙' },
];

export const GOAL_OPTIONS: Option<Goal>[] = [
  { value: 'literacy', ur: 'پڑھنا لکھنا سیکھنا', s: 'پڑھنا لکھنا', emoji: '✍️' },
  { value: 'help_children', ur: 'بچوں کی پڑھائی میں مدد کرنا', s: 'بچوں کی مدد', emoji: '👩‍👧' },
  { value: 'matric', ur: 'میٹرک کرنا', s: 'میٹرک', emoji: '🎓' },
  { value: 'skill', ur: 'ہنر سیکھنا (سلائی، بیوٹی، کمپیوٹر)', s: 'ہنر', emoji: '🧵' },
  { value: 'job', ur: 'نوکری یا کمائی', s: 'کمائی', emoji: '💼' },
  { value: 'further', ur: 'آگے پڑھنا (انٹر / کالج)', s: 'کالج', emoji: '📚' },
];

export const BARRIER_OPTIONS: Option<Barrier>[] = [
  { value: 'cost', ur: 'فیس اور خرچ', s: 'پیسے', emoji: '💰' },
  { value: 'childcare', ur: 'بچوں کی دیکھ بھال', s: 'بچے', emoji: '👶' },
  { value: 'transport', ur: 'آنے جانے کا مسئلہ', s: 'سفر', emoji: '🚌' },
  { value: 'safety', ur: 'حفاظت کا خدشہ', s: 'حفاظت', emoji: '🛡️' },
  { value: 'permission', ur: 'گھر والوں کی اجازت', s: 'گھر کی اجازت', emoji: '👪' },
  { value: 'time', ur: 'وقت کی کمی', s: 'وقت', emoji: '⏰' },
  { value: 'none', ur: 'کوئی رکاوٹ نہیں', s: 'کوئی نہیں', emoji: '✅' },
];

export const CONTACT_OPTIONS: Option<ContactMethod>[] = [
  { value: 'call', ur: 'فون کال', s: 'فون', emoji: '📞' },
  { value: 'whatsapp', ur: 'واٹس ایپ', emoji: '💬' },
  { value: 'sms', ur: 'SMS پیغام', emoji: '✉️' },
  { value: 'facilitator', ur: 'فیسلیٹیٹر کے ذریعے', s: 'معاون', emoji: '🤝' },
  { value: 'none', ur: 'مجھ سے رابطہ نہ کریں', s: 'رابطہ نہیں', emoji: '🚫' },
];

export const SAFE_TIME_OPTIONS: Option<SafeTime>[] = [
  { value: 'morning', ur: 'صبح', emoji: '🌅' },
  { value: 'afternoon', ur: 'دوپہر', emoji: '☀️' },
  { value: 'evening', ur: 'شام', emoji: '🌙' },
];

export const ENUMS = {
  last_grade: GRADE_OPTIONS.map((o) => o.value),
  evidence: EVIDENCE_OPTIONS.map((o) => o.value),
  reading: READING_OPTIONS.map((o) => o.value),
  travel: TRAVEL_OPTIONS.map((o) => o.value),
  study_time: STUDY_TIME_OPTIONS.map((o) => o.value),
  goal: GOAL_OPTIONS.map((o) => o.value),
  barriers: BARRIER_OPTIONS.map((o) => o.value),
  contact_method: CONTACT_OPTIONS.map((o) => o.value),
  safe_time: SAFE_TIME_OPTIONS.map((o) => o.value),
} as const;

export function labelOf<T extends string>(opts: Option<T>[], v?: T | null): string {
  return opts.find((o) => o.value === v)?.ur ?? '';
}
