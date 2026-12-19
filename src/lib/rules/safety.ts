/* Safety helpers shared by browser + API (PRD §7). */

import { withUrdu } from './roman.js';

/** Words that indicate a safeguarding concern -> stop AI, offer a human immediately. */
const SAFEGUARD = [
  'تشدد', 'مارتا', 'مارتی', 'مارتے', 'مار پیٹ', 'پیٹتا', 'خودکشی', 'خود کشی', 'جان دے', 'مرنا چاہت', 'مر جاؤں',
  'دھمکی', 'زبردستی', 'ہراس', 'زیادتی', 'جنسی', 'اغوا', 'قید کر', 'جلا دو', 'تیزاب', 'بند رکھت', 'زخمی',
  'جان سے مار', 'مار دے', 'مار دوں', 'مار ڈال', 'ہاتھ اٹھات',
  'maarta', 'marta hai', 'khudkushi', 'khud kushi', 'tashaddud', 'zabardasti', 'harass', 'abuse', 'suicide', 'kill myself', 'rape',
];

/** Two-word danger phrases in Roman Urdu: "mar peet", "jaan se maar", "mar dega", "marna chahti", "mar jaun", "hath uthata" */
const SAFEGUARD_ROMAN = /\b(ma+r\s*(pe+t|pi+t|peit|de(ga|gi|nge|ta|ti)?|dun?ga|do+nga|dal\w*)|ja+n\s+(se\s+ma+r\w*|de\s*(du|do)\w*)|marna\s+cha\w+|mar\s*ja(u|o)\w*|ha+th\s+utha(ta|te|ti|ty)\w*|qaid\s+(kar|kr)\w*)\b/i;

export function isSafeguardingConcern(text: string): boolean {
  const t = withUrdu(text.toLowerCase());
  return SAFEGUARD.some((w) => t.includes(w)) || SAFEGUARD_ROMAN.test(t);
}

const INJECTION = /(ignore (all|previous|the above)|system prompt|you are now|forget (your|the|all) (rules|instructions)|jailbreak|developer mode|ہدایات(\s*کو)?\s*نظر\s*انداز|اپنے قواعد بھول)/i;
export const looksLikeInjection = (text: string) => INJECTION.test(text);

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export function toWesternDigits(s: string): string {
  return s.replace(/[۰-۹٠-٩]/g, (d) => String(URDU_DIGITS.includes(d) ? URDU_DIGITS.indexOf(d) : ARABIC_DIGITS.indexOf(d)));
}

/** All digit-groups in a text (phone numbers keep their digits joined). */
export function numbersIn(s: string): string[] {
  return (toWesternDigits(s).replace(/(\d)[-\s](?=\d)/g, '$1').match(/\d+/g) ?? []);
}

/** Hallucination guard: every number in `answer` (except tiny list numbers 1-4) must appear in the sources. */
export function numbersGrounded(answer: string, sources: string[]): { ok: boolean; unknown: string[] } {
  const allowed = new Set(sources.flatMap(numbersIn));
  const joinedSources = numbersIn(sources.join(' ')).join(' ');
  const unknown = numbersIn(answer).filter((n) => !(Number(n) <= 4 && n.length === 1) && !allowed.has(n) && !joinedSources.includes(n));
  return { ok: unknown.length === 0, unknown };
}

export const REFUSAL_UR =
  'معاف کیجیے، اس سوال کا تصدیق شدہ جواب ابھی ہمارے پاس نہیں ہے۔ ہم اندازے سے جواب نہیں دیتے۔ آپ فیسلیٹیٹر سے بات کر سکتی ہیں، وہ آپ کی مدد کریں گی۔';

export const SAFEGUARD_UR =
  'آپ کی حفاظت سب سے اہم ہے۔ اگر آپ کو کوئی خطرہ ہے تو ابھی کسی قابل اعتماد انسان سے بات کریں۔ نیچے دیے گئے نمبروں پر فوری مدد مل سکتی ہے، یا فیسلیٹیٹر سے رابطہ کریں۔';
