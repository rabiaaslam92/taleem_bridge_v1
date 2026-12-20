/* Whole-app search for learners (text or voice). Runs on the phone: free, instant, works offline.
 * Understands Urdu script and Roman Urdu ("sabaq", "markaz"). Returns screens to open, approved FAQ answers
 * and district shortcuts. Anything it cannot place is offered to the grounded "ask a question" screen. */
import { DISTRICTS } from '../data/areas';
import type { FaqItem } from '../data/faq';
import { findPlace } from './rules/places';
import { withUrdu } from './rules/roman';

export interface Destination { id: string; emoji: string; title_ur: string; to: string; keys: string[] }
export type SearchHit =
  | { kind: 'go'; id: string; emoji: string; title_ur: string; to: string; score: number }
  | { kind: 'faq'; id: string; q_ur: string; a_ur: string; score: number };

/** Unify Arabic/Urdu letter variants, drop diacritics and punctuation. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[هۃة]/g, 'ہ')
    .replace(/[؟?!،,.۔"'()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const DESTINATIONS: Destination[] = [
  { id: 'lesson', emoji: '📺', title_ur: 'آج کا سبق کھولیں', to: '/learn?play=next',
    keys: ['سبق', 'اسباق', 'ویڈیو', 'وڈیو', 'پڑھائی', 'سیکھ', 'کلاس', 'حساب', 'اردو پڑھ', 'lesson', 'sabaq', 'sabak', 'sabq', 'video', 'seekh', 'sikh', 'parhai', 'class'] },
  { id: 'centres', emoji: '📍', title_ur: 'قریبی مراکز', to: '/centres',
    keys: ['مرکز', 'مراکز', 'سکول', 'اسکول', 'سنٹر', 'سینٹر', 'داخل', 'قریب', 'کہاں', 'ڈھونڈ', 'پتہ', 'دفتر', 'markaz', 'marakiz', 'school', 'center', 'centre', 'dakhla', 'kahan', 'dhoond', 'qareeb', 'nearby'] },
  { id: 'plan', emoji: '📅', title_ur: 'میرا ایک سال کا پلان', to: '/plan',
    keys: ['پلان', 'منصوبہ', 'سال', 'ہفتے', 'ہفتہ', 'اگلا قدم', 'plan', 'hafta', 'saal', 'agla qadam'] },
  { id: 'pathway', emoji: '🧭', title_ur: 'آپ کا راستہ', to: '/pathway',
    keys: ['راستہ', 'رستہ', 'راستے', 'آگے', 'کیا کروں', 'میٹرک', 'rasta', 'raasta', 'aage', 'matric'] },
  { id: 'start', emoji: '▶️', title_ur: 'نئے سرے سے شروع کریں', to: '/start',
    keys: ['شروع', 'نیا', 'دوبارہ', 'سوالات', 'shuru', 'start', 'dobara', 'naya'] },
  { id: 'speak', emoji: '🎤', title_ur: 'بول کر اپنے بارے میں بتائیں', to: '/speak',
    keys: ['بول کر', 'آواز', 'بتاؤں', 'بتانا', 'bol kar', 'awaz', 'aawaz', 'batana'] },
  { id: 'ask', emoji: '💬', title_ur: 'سوال پوچھیں', to: '/ask',
    keys: ['سوال', 'پوچھ', 'جواب', 'sawal', 'swal', 'pooch', 'puch', 'jawab'] },
  { id: 'progress', emoji: '📈', title_ur: 'میری پیش رفت اور ریفرل', to: '/progress',
    keys: ['پیش رفت', 'ترقی', 'ریفرل', 'حوالہ', 'progress', 'referral', 'taraqqi'] },
  { id: 'help', emoji: '🤝', title_ur: 'مدد لیں — فیسلیٹیٹر سے بات', to: '#help',
    keys: ['مدد', 'فیسلیٹیٹر', 'سہولت کار', 'بات کر', 'ہیلپ', 'madad', 'help', 'facilitator', 'baat'] },
  { id: 'login', emoji: '🔑', title_ur: 'فون نمبر اور PIN سے داخل ہوں', to: '/login',
    keys: ['لاگ ان', 'داخل ہو', 'پن', 'pin', 'login', 'log in', 'sign in'] },
  { id: 'register', emoji: '💾', title_ur: 'اپنا پلان محفوظ کریں (رجسٹر)', to: '/register',
    keys: ['رجسٹر', 'محفوظ', 'اکاؤنٹ', 'register', 'save', 'mehfooz', 'account'] },
  { id: 'privacy', emoji: '🛡️', title_ur: 'میرا ڈیٹا اور پرائیویسی', to: '/privacy',
    keys: ['ڈیٹا', 'پرائیویسی', 'ختم کر', 'مٹا', 'حذف', 'data', 'privacy', 'delete', 'khatam'] },
  { id: 'home', emoji: '🏠', title_ur: 'ہوم', to: '/home', keys: ['ہوم', 'گھر', 'home', 'ghar'] },
];

const STOP = new Set(['کیا', 'ہے', 'میں', 'کی', 'کا', 'کے', 'کو', 'سے', 'اور', 'ہیں', 'یہ', 'وہ', 'تو', 'بھی', 'ہوں', 'کر', 'کیسے', 'کون', 'کب', 'مجھے', 'میری', 'میرا', 'اپنا', 'اپنے', 'پر', 'نہیں', 'ہو', 'گی', 'گا', 'سکتی', 'چاہیے', 'کریں', 'کھولیں', 'دکھائیں', 'mera', 'meri', 'ka', 'ki', 'ke', 'kaise', 'kya', 'hai', 'karen', 'kholen', 'aaj', 'ajj', 'aj']);
const words = (s: string) => norm(s).split(' ').filter((t) => t.length > 1 && !STOP.has(t));

function scoreDest(q: string, d: Destination): number {
  const toks = q.split(' ');
  let s = 0;
  for (const raw of d.keys) {
    const k = norm(raw);
    // short keys ("پن", "سال", "pin") must be a whole word, or they match inside "اپنا", "پنجاب"…
    const hit = k.length <= 3 && !k.includes(' ') ? toks.includes(k) : q.includes(k);
    if (hit) s += k.includes(' ') ? 3 : 2;
  }
  return s;
}

function scoreFaq(q: string, qWords: string[], f: FaqItem): number {
  const hay = norm(`${f.q_ur} ${f.tags.join(' ')}`);
  const toks = q.split(' ');
  // short tags ("ai", "pin") must be whole words, or "kaise" would match "ai"
  const tag = f.tags.some((t) => { const n = norm(t); return n.length > 3 ? q.includes(n) : n.length > 1 && toks.includes(n); }) ? 2 : 0;
  return qWords.filter((w) => hay.includes(w)).length + tag;
}

export function searchApp(query: string, faq: FaqItem[], opts: { hasPathway?: boolean } = {}): SearchHit[] {
  const q = norm(withUrdu(query));
  if (!q) return [];
  const qWords = [...new Set(words(q))];
  const hits: SearchHit[] = [];

  for (const d of DESTINATIONS) {
    let s = scoreDest(q, d);
    if (!s) continue;
    if (d.id === 'lesson' && /(آج|aaj|ajj|\baj\b)/.test(q)) s += 2; // "aaj ka sabaq"
    const to = d.id === 'pathway' && !opts.hasPathway ? '/start' : d.to;
    hits.push({ kind: 'go', id: d.id, emoji: d.emoji, title_ur: d.title_ur, to, score: s });
  }
  // district names -> that district's centres ("لاہور میں مرکز")
  for (const dist of DISTRICTS) {
    if (q.includes(norm(dist.ur)) || q.includes(dist.key)) {
      hits.push({ kind: 'go', id: `d-${dist.key}`, emoji: '📍', title_ur: `${dist.ur} کے مراکز`, to: `/centres?d=${dist.key}`, score: 4 });
    }
  }
  const place = findPlace(query);
  if (place.area_text && !hits.some((h) => h.id === `d-${place.district}`)) {
    hits.push({ kind: 'go', id: `d-${place.district}`, emoji: '📍', title_ur: `${place.area_text} کے قریب مراکز`, to: `/centres?d=${place.district}`, score: 4 });
  }
  for (const f of faq) {
    const s = scoreFaq(q, qWords, f);
    if (s >= 2) hits.push({ kind: 'faq', id: f.id, q_ur: f.q_ur, a_ur: f.a_ur, score: s });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 6);
}

/** For voice: open a screen straight away when one screen clearly wins. */
export function clearWinner(hits: SearchHit[]): Extract<SearchHit, { kind: 'go' }> | null {
  const [a, b] = hits;
  if (!a || a.kind !== 'go') return null;
  if (b && b.score >= a.score) return null;
  return a;
}
