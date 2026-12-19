/* Offline / no-AI fallbacks:
 *  - matchFaq: keyword match of a question against approved FAQ
 *  - extractLocal: very small rule-based extractor from Urdu or Roman Urdu text to intake fields
 * Used when Groq is unavailable (rate limit, no key, offline) so the app keeps working. */
import { DISTRICTS } from '../../data/areas.js';
import type { FaqItem } from '../../data/faq.js';
import { romanToUrdu, withUrdu } from './roman.js';
import { toWesternDigits } from './safety.js';
import type { Barrier, IntakeAnswers } from './types.js';

const STOP = new Set(['کیا', 'ہے', 'میں', 'کی', 'کا', 'کے', 'کو', 'سے', 'اور', 'ہیں', 'یہ', 'وہ', 'تو', 'بھی', 'ہوں', 'کر', 'کیسے', 'کون', 'کب', 'مجھے', 'میری', 'میرا', 'اپنے', 'پر', 'نہیں', 'ہو', 'گی', 'گا', 'سکتی', 'سکتا', 'چاہیے']);

const tokens = (s: string) =>
  s.replace(/[؟?!،,.۔"'()]/g, ' ').split(/\s+/).map((t) => t.trim()).filter((t) => t.length > 1 && !STOP.has(t));

export function matchFaq(question: string, faq: FaqItem[]): FaqItem | null {
  question = withUrdu(question.toLowerCase());
  const q = [...new Set(tokens(question))];
  if (!q.length) return null;
  let best: { f: FaqItem; s: number } | null = null;
  for (const f of faq) {
    const hay = `${f.q_ur} ${f.tags.join(' ')}`.toLowerCase();
    const tagHit = f.tags.some((t) => question.includes(t.toLowerCase())) ? 2 : 0;
    const s = q.filter((t) => hay.includes(t)).length + tagHit;
    if (!best || s > best.s) best = { f, s };
  }
  return best && best.s >= 2 ? best.f : null;
}

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

export function extractLocal(raw: string): IntakeAnswers {
  const t = toWesternDigits(romanToUrdu(raw.toLowerCase()));
  const a: IntakeAnswers = {};

  // grade
  if (has(t, ['کبھی اسکول نہیں', 'اسکول نہیں گئی', 'سکول نہیں گئی', 'ان پڑھ', 'کبھی نہیں پڑھ'])) a.last_grade = 'none';
  else if (has(t, ['انٹر', 'ایف اے', 'ایف ایس سی', 'بی اے', 'گریجویشن', 'بارہویں', '12 جماعت'])) a.last_grade = 'inter';
  else if (has(t, ['میٹرک پاس', 'دسویں', '10 جماعت', '11 جماعت', 'دس جماعت', 'میٹرک کی ہے', 'میٹرک کیا'])) a.last_grade = 'matric';
  else if (has(t, ['آٹھ جماعت', 'آٹھ کلاس', 'اٹھویں', 'آٹھویں', '8 جماعت', '8 کلاس', 'مڈل', 'نویں', '9 جماعت', 'نو جماعت'])) a.last_grade = 'middle';
  else if (has(t, ['پانچ جماعت', 'پانچ کلاس', 'پانچویں', '5 جماعت', '5 کلاس', 'پرائمری', 'چھٹی', 'ساتویں', 'چھ جماعت', 'سات جماعت', '6 جماعت', '7 جماعت'])) a.last_grade = 'primary';
  else if (has(t, ['پہلی', 'دوسری', 'تیسری', 'چوتھی', 'دو جماعت', 'تین جماعت', 'چار جماعت', '1 جماعت', '2 جماعت', '3 جماعت', '4 جماعت', '2 کلاس', '3 کلاس', '4 کلاس'])) a.last_grade = 'some_primary';
  else if (has(t, ['نہیں پڑھی', 'نہیں پڑھا'])) a.last_grade = 'none'; // last: "آٹھویں سے آگے نہیں پڑھی" is not 'none'

  if (has(t, ['سرٹیفکیٹ ہے', 'رزلٹ کارڈ ہے', 'سند ہے', 'سرٹیفیکیٹ ہے'])) a.evidence = 'yes';
  else if (has(t, ['سرٹیفکیٹ نہیں', 'کوئی ثبوت نہیں', 'سند نہیں', 'رزلٹ کارڈ نہیں'])) a.evidence = 'no';

  if (has(t, ['پڑھ نہیں سکتی', 'پڑھنا نہیں آتا', 'لکھنا نہیں آتا', 'پڑھ نہیں پات', 'مشکل ہوتی'])) a.reading = 'low';
  else if (has(t, ['تھوڑا پڑھ', 'تھوڑا بہت', 'کچھ کچھ'])) a.reading = 'some';
  else if (has(t, ['آسانی سے پڑھ', 'اچھا پڑھ', 'روانی'])) a.reading = 'good';

  // goal (order matters)
  if (has(t, ['نوکری', 'کمائی', 'کمانا', 'روزگار', 'پیسے کمانا'])) a.goal = 'job';
  else if (has(t, ['سلائی', 'کڑھائی', 'بیوٹی', 'پارلر', 'کمپیوٹر', 'ہنر', 'کورس'])) a.goal = 'skill';
  else if (has(t, ['میٹرک کرنا', 'میٹرک کر', 'میٹرک کا امتحان'])) a.goal = 'matric';
  else if (has(t, ['بچوں کو پڑھا', 'بچوں کی پڑھائی', 'بچوں کا ہوم ورک'])) a.goal = 'help_children';
  else if (has(t, ['انٹر کرنا', 'کالج', 'آگے پڑھنا', 'یونیورسٹی'])) a.goal = 'further';
  else if (has(t, ['پڑھنا لکھنا سیکھ', 'پڑھنا سیکھ', 'لکھنا سیکھ'])) a.goal = 'literacy';

  const barriers: Barrier[] = [];
  if (has(t, ['فیس', 'پیسے نہیں', 'خرچ', 'غریب', 'مہنگا'])) barriers.push('cost');
  if (has(t, ['بچے چھوٹے', 'چھوٹے بچے', 'بچوں کو کون', 'بچوں کی دیکھ', 'بچے ہیں'])) barriers.push('childcare');
  if (has(t, ['کرایہ', 'دور ہے', 'سواری', 'ٹرانسپورٹ'])) barriers.push('transport');
  if (has(t, ['ڈر', 'حفاظت', 'محفوظ نہیں'])) barriers.push('safety');
  if (has(t, ['اجازت', 'شوہر نہیں مان', 'گھر والے نہیں', 'سسرال'])) barriers.push('permission');
  if (has(t, ['وقت نہیں', 'وقت کم', 'مصروف'])) barriers.push('time');
  if (barriers.length) a.barriers = barriers;

  if (has(t, ['گھر سے باہر نہیں', 'باہر نہیں جا سکتی', 'گھر پر ہی'])) a.travel = 'home';
  else if (has(t, ['پیدل'])) a.travel = 'walk';
  else if (has(t, ['رکشہ', 'چنگچی'])) a.travel = 'rickshaw';
  else if (has(t, ['بس سے', 'بس میں', 'ویگن'])) a.travel = 'bus';

  // hours: "روزانہ 1 گھنٹہ" -> weekly
  // number words count too, and a range ("دو تین گھنٹے") uses its lower end
  const NUM = ['ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو', 'دس'];
  const h = t.replace(/[^\s،,.۔]+/g, (w) => (NUM.includes(w) ? String(NUM.indexOf(w) + 1) : w));
  const N = String.raw`(\d+)(?:\s*(?:سے|یا|-|–)?\s*\d+)?\s*گھنٹ`;
  const find = (...res: string[]) => { for (const r of res) { const m = h.match(new RegExp(r)); if (m) return Number(m[1]); } return null; };
  const daily = find(String.raw`(?:روزانہ|روز|ہر دن)[^\d]{0,12}${N}`, String.raw`${N}[^\s\d]*\s*(?:روزانہ|روز|ہر دن)`);
  const weekly = daily === null ? find(String.raw`ہفت[^\d]{0,12}${N}`, String.raw`${N}[^\d]{0,10}ہفت`) : null;
  const hours = daily !== null ? daily * 7 : weekly;
  if (hours !== null) a.study_time = hours < 3 ? 'lt3' : hours <= 6 ? '3to6' : hours <= 10 ? '6to10' : 'gt10';
  else if (has(t, ['آدھا گھنٹہ', 'تھوڑا وقت'])) a.study_time = '3to6';

  // whole words only: "دیر سے" is not the district Dir
  const padded = ` ${t.replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const d = DISTRICTS.find((x) => padded.includes(` ${x.ur} `))
    ?? DISTRICTS.find((x) => { const first = x.ur.split(' ')[0]; return first.length >= 6 ? t.includes(first) : first.length >= 4 && padded.includes(` ${first} `); });
  if (d) { a.district = d.key; a.province = d.province; }

  return a;
}
