/* Demo / test data for every table (TESTING ONLY).
 *
 *   npx tsx scripts/seed-demo.ts            -> remove old demo data, then add fresh demo data
 *   npx tsx scripts/seed-demo.ts --clear    -> remove demo data only
 *   npx tsx scripts/seed-demo.ts --reset-stats  -> also wipe ALL events, AI log, unanswered questions, PIN lockouts
 *
 * Reads VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and PIN_PEPPER from .env.local.
 * Every demo row is tagged so it can be removed without touching real users:
 *   - demo learners: auth user_metadata.demo = true, phones 0300-0000101 … 0300-0000120
 *   - no demo centres are added; old ones (admin_notes = 'DEMO') are removed
 *   - events / AI log: session_id starts with "demo-"
 * Demo learners can sign in with phone 0300-0000101 … 0300-0000120 and PIN 2580. */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

for (const l of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const { decide } = await import('../src/lib/rules/engine.ts');
const { buildPlan } = await import('../src/lib/rules/plan.ts');
const { phoneHash, learnerEmail, learnerPassword } = await import('../api/_lib/pin.ts');
import type { IntakeAnswers } from '../src/lib/rules/types.ts';

const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const DEMO_PIN = '2580';
const GUEST_PHONE = '03000009100'; // the one demo help request that has no learner
const day = 86_400_000;
const ago = (d: number, h = 10) => new Date(Date.now() - d * day + h * 3_600_000 - 12 * 3_600_000).toISOString();
const dateAgo = (d: number) => ago(d).slice(0, 10);
const must = <T>(r: { data: T; error: unknown }, what: string): T => {
  if (r.error) throw new Error(`${what}: ${(r.error as Error).message ?? JSON.stringify(r.error)}`);
  return r.data;
};

async function demoUserIds(): Promise<string[]> {
  const ids: string[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    ids.push(...data.users.filter((u) => u.user_metadata?.demo === true).map((u) => u.id));
    if (data.users.length < 1000) break;
  }
  return ids;
}

async function clearDemo() {
  const ids = await demoUserIds();
  if (ids.length) {
    // rows that only "set null" on delete must be removed explicitly
    must(await db.from('unanswered_questions').delete().in('user_id', ids), 'unanswered');
    must(await db.from('help_requests').delete().in('learner_id', ids), 'help');
    must(await db.from('ai_audit_log').delete().in('user_id', ids), 'audit by user');
  }
  must(await db.from('help_requests').delete().eq('contact_phone', GUEST_PHONE), 'guest help');
  must(await db.from('centres').delete().eq('admin_notes', 'DEMO'), 'centres');
  must(await db.from('events').delete().like('session_id', 'demo-%'), 'events');
  must(await db.from('ai_audit_log').delete().like('session_id', 'demo-%'), 'audit');
  for (const id of ids) {
    const { error } = await db.auth.admin.deleteUser(id); // cascades to profile, intakes, plans, referrals, notes…
    if (error) throw error;
  }
  console.log(`removed demo data (${ids.length} demo users)`);
}

async function resetStats() {
  must(await db.from('events').delete().gte('id', 0), 'events');
  must(await db.from('ai_audit_log').delete().not('id', 'is', null), 'audit');
  must(await db.from('unanswered_questions').delete().not('id', 'is', null), 'unanswered');
  must(await db.from('pin_attempts').delete().not('phone_hash', 'is', null), 'pin attempts');
  console.log('cleared all events, AI log, unanswered questions and PIN lockouts');
}

async function staff() {
  const rows = must(await db.from('profiles').select('id,role').in('role', ['admin', 'facilitator']).eq('is_active', true).order('created_at'), 'staff') as { id: string; role: string }[];
  return { admin: rows.find((r) => r.role === 'admin')?.id ?? null, facs: rows.filter((r) => r.role === 'facilitator').map((r) => r.id) };
}

async function makeUser(email: string, password: string, meta: Record<string, unknown>) {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { ...meta, demo: true } });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  return data.user.id;
}

interface DemoLearner {
  name: string;
  phone: string; // 03000000101…
  days: number; // registered N days ago
  answers: IntakeAnswers;
  source: 'tap' | 'voice' | 'voice_free' | 'facilitator';
  assisted: boolean;
  done: number; // milestones ticked
  review?: 'reviewed' | 'overridden';
  referral?: { centre: string; status: 'requested' | 'contacted' | 'visited' | 'applied' | 'enrolled' | 'not_yet' };
}

const LEARNERS: DemoLearner[] = [
  { name: 'شازیہ بی بی', phone: '03000000101', days: 27, source: 'voice_free', assisted: false, done: 4, review: 'reviewed',
    answers: { last_grade: 'none', reading: 'low', province: 'punjab', district: 'rawalpindi', area_text: 'ڈھوک کالا خان', travel: 'walk', study_time: '3to6', goal: 'literacy', barriers: ['childcare'], contact_method: 'whatsapp', safe_time: 'afternoon', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-rawalpindi', status: 'enrolled' } },
  { name: 'نسرین اختر', phone: '03000000102', days: 24, source: 'tap', assisted: false, done: 2,
    answers: { last_grade: 'primary', reading: 'some', province: 'punjab', district: 'lahore', travel: 'rickshaw', study_time: '6to10', goal: 'matric', barriers: ['cost', 'time'], contact_method: 'call', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-lahore', status: 'visited' } },
  { name: 'رخسانہ کوثر', phone: '03000000103', days: 20, source: 'facilitator', assisted: true, done: 3, review: 'overridden',
    answers: { last_grade: 'middle', reading: 'good', province: 'punjab', district: 'rawalpindi', travel: 'bus', study_time: '6to10', goal: 'matric', barriers: ['permission'], contact_method: 'facilitator', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-rawalpindi', status: 'applied' } },
  { name: 'پروین فاطمہ', phone: '03000000104', days: 16, source: 'voice', assisted: false, done: 1,
    answers: { last_grade: 'some_primary', reading: 'some', province: 'sindh', district: 'karachi', travel: 'walk', study_time: 'lt3', goal: 'help_children', barriers: ['childcare', 'time'], contact_method: 'whatsapp', safe_time: 'evening', consent_referral: true, consent_followup: false },
    referral: { centre: 'nchd-karachi', status: 'contacted' } },
  { name: 'صائمہ خان', phone: '03000000105', days: 12, source: 'tap', assisted: false, done: 0,
    answers: { last_grade: 'matric', reading: 'good', province: 'kp', district: 'peshawar', travel: 'bus', study_time: 'gt10', goal: 'skill', barriers: ['safety', 'transport'], contact_method: 'sms', safe_time: 'afternoon', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-peshawar', status: 'requested' } },
  { name: 'کوثر پروین', phone: '03000000106', days: 9, source: 'facilitator', assisted: true, done: 2,
    answers: { last_grade: 'none', reading: 'low', province: 'punjab', district: 'rawalpindi', travel: 'home', study_time: 'lt3', goal: 'job', barriers: ['cost', 'permission', 'childcare'], contact_method: 'facilitator', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-rawalpindi', status: 'not_yet' } },
  { name: 'زرینہ بیگم', phone: '03000000107', days: 5, source: 'voice_free', assisted: false, done: 0,
    answers: { last_grade: 'middle', province: 'ict', district: 'islamabad', travel: 'rickshaw', study_time: '3to6', goal: 'further', barriers: ['none'], contact_method: 'whatsapp', safe_time: 'evening', consent_referral: false, consent_followup: false } },
  { name: 'فرزانہ ملک', phone: '03000000108', days: 2, source: 'tap', assisted: false, done: 0,
    answers: { last_grade: 'inter', reading: 'good', province: 'punjab', district: 'lahore', travel: 'bus', study_time: '6to10', goal: 'job', barriers: ['time'], contact_method: 'call', safe_time: 'afternoon', consent_referral: true, consent_followup: true } },
  { name: 'عائشہ نور', phone: '03000000109', days: 30, source: 'voice_free', assisted: false, done: 5, review: 'reviewed',
    answers: { last_grade: 'middle', reading: 'good', province: 'punjab', district: 'rawalpindi', area_text: 'راولپنڈی شہر', travel: 'rickshaw', study_time: '6to10', goal: 'skill', barriers: ['transport'], contact_method: 'call', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'tevta-kartarpura', status: 'enrolled' } },
  { name: 'ثنا رشید', phone: '03000000110', days: 28, source: 'tap', assisted: false, done: 3, review: 'reviewed',
    answers: { last_grade: 'matric', reading: 'good', province: 'punjab', district: 'rawalpindi', area_text: 'ٹیکسلا', travel: 'walk', study_time: 'gt10', goal: 'skill', barriers: ['cost'], contact_method: 'whatsapp', safe_time: 'afternoon', consent_referral: true, consent_followup: true },
    referral: { centre: 'tevta-taxila', status: 'enrolled' } },
  { name: 'مریم بی بی', phone: '03000000111', days: 26, source: 'facilitator', assisted: true, done: 2, review: 'overridden',
    answers: { last_grade: 'none', reading: 'low', province: 'punjab', district: 'rawalpindi', area_text: 'گوجر خان', travel: 'walk', study_time: 'lt3', goal: 'literacy', barriers: ['permission'], contact_method: 'facilitator', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-rawalpindi', status: 'contacted' } },
  { name: 'حلیمہ سعدیہ', phone: '03000000112', days: 23, source: 'voice_free', assisted: false, done: 3,
    answers: { last_grade: 'middle', reading: 'good', province: 'punjab', district: 'rawalpindi', area_text: 'کہوٹہ', travel: 'walk', study_time: '3to6', goal: 'skill', barriers: ['childcare'], contact_method: 'call', safe_time: 'afternoon', consent_referral: true, consent_followup: true },
    referral: { centre: 'tevta-kahuta', status: 'applied' } },
  { name: 'سمیرا یوسف', phone: '03000000113', days: 21, source: 'tap', assisted: false, done: 2,
    answers: { last_grade: 'matric', reading: 'good', province: 'punjab', district: 'rawalpindi', area_text: 'راولپنڈی شہر', travel: 'bus', study_time: '6to10', goal: 'job', barriers: ['cost'], contact_method: 'whatsapp', safe_time: 'evening', consent_referral: true, consent_followup: true },
    referral: { centre: 'behbud-rawalpindi', status: 'visited' } },
  { name: 'نازیہ بشیر', phone: '03000000114', days: 18, source: 'voice', assisted: false, done: 1,
    answers: { last_grade: 'middle', reading: 'some', province: 'ict', district: 'islamabad', travel: 'home', study_time: '3to6', goal: 'matric', barriers: ['childcare'], contact_method: 'call', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'aiou-main', status: 'contacted' } },
  { name: 'شبانہ عباس', phone: '03000000115', days: 15, source: 'facilitator', assisted: true, done: 1, review: 'reviewed',
    answers: { last_grade: 'some_primary', reading: 'low', province: 'punjab', district: 'murree', travel: 'walk', study_time: '3to6', goal: 'help_children', barriers: ['transport'], contact_method: 'facilitator', safe_time: 'afternoon', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-rawalpindi', status: 'requested' } },
  { name: 'گلناز بی بی', phone: '03000000116', days: 13, source: 'tap', assisted: false, done: 1,
    answers: { last_grade: 'primary', reading: 'some', province: 'kp', district: 'peshawar', travel: 'rickshaw', study_time: '3to6', goal: 'skill', barriers: ['permission'], contact_method: 'call', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'nchd-peshawar', status: 'contacted' } },
  { name: 'فوزیہ رحمان', phone: '03000000117', days: 10, source: 'voice_free', assisted: false, done: 1,
    answers: { last_grade: 'inter', reading: 'good', province: 'punjab', district: 'rawalpindi', area_text: 'راولپنڈی کینٹ', travel: 'bus', study_time: 'gt10', goal: 'job', barriers: ['time'], contact_method: 'whatsapp', safe_time: 'evening', consent_referral: true, consent_followup: true },
    referral: { centre: 'hashoo-hunar-rwp', status: 'requested' } },
  { name: 'یاسمین اختر', phone: '03000000118', days: 7, source: 'tap', assisted: false, done: 0,
    answers: { last_grade: 'none', reading: 'low', province: 'punjab', district: 'faisalabad', travel: 'walk', study_time: 'lt3', goal: 'literacy', barriers: ['cost'], contact_method: 'call', safe_time: 'afternoon', consent_referral: false, consent_followup: false } },
  { name: 'طاہرہ محمود', phone: '03000000119', days: 4, source: 'voice', assisted: false, done: 0,
    answers: { last_grade: 'primary', reading: 'some', province: 'punjab', district: 'rawalpindi', area_text: 'کلر سیداں', travel: 'walk', study_time: '3to6', goal: 'skill', barriers: ['childcare'], contact_method: 'whatsapp', safe_time: 'morning', consent_referral: true, consent_followup: true },
    referral: { centre: 'tevta-kallar-syedan', status: 'requested' } },
  { name: 'روبینہ شاہین', phone: '03000000120', days: 1, source: 'tap', assisted: false, done: 0,
    answers: { last_grade: 'matric', reading: 'good', province: 'sindh', district: 'karachi', travel: 'bus', study_time: '6to10', goal: 'further', barriers: ['time'], contact_method: 'call', safe_time: 'evening', consent_referral: false, consent_followup: false } },
];

const FLOW: ('requested' | 'contacted' | 'visited' | 'applied' | 'enrolled')[] = ['requested', 'contacted', 'visited', 'applied', 'enrolled'];

async function seed() {
  const { admin, facs } = await staff();
  const facOf = (i: number) => facs[i % Math.max(1, facs.length)] ?? null; // learners are shared between the facilitators
  if (!facs.length) console.warn('no facilitator account found: assisted learners will have no facilitator');

  const learnerIds: string[] = [];
  let evN = 0;
  const events: Record<string, unknown>[] = [];
  const ev = (sid: string, uid: string | null, event: string, d: number, props: Record<string, unknown> = {}) =>
    events.push({ session_id: sid, user_id: uid, event, props, created_at: ago(d, 9 + (evN++ % 8)) });

  for (const [i, L] of LEARNERS.entries()) {
    const fac = facOf(i);
    const hash = phoneHash(`92${L.phone.slice(1)}`);
    const id = await makeUser(learnerEmail(hash), learnerPassword(hash, DEMO_PIN), { kind: 'learner' });
    learnerIds.push(id);
    const created = ago(L.days);
    must(await db.from('profiles').upsert({
      id, role: 'learner', display_name: L.name, phone_hash: hash, phone_last4: L.phone.slice(-4),
      contact_phone: L.answers.consent_followup && L.answers.contact_method === 'call' ? L.phone : null,
      province: L.answers.province, district: L.answers.district,
      assigned_facilitator: L.assisted || L.review || i % 5 !== 4 ? fac : null, created_by: L.assisted ? fac : null, created_at: created,
    }), 'profile');
    must(await db.from('consents').insert({ learner_id: id, data_use: true, ai_processing: L.source !== 'tap' || i % 3 !== 0, referral: !!L.answers.consent_referral, followup: !!L.answers.consent_followup, created_at: created }), 'consent');

    const intake = must(await db.from('intakes').insert({ learner_id: id, answers: L.answers, source: L.source, completed_at: created, created_by: L.assisted ? fac : null, created_at: created }).select('id').single(), 'intake') as { id: string };
    const output = decide(L.answers);
    const pw = must(await db.from('pathway_outputs').insert({ learner_id: id, intake_id: intake.id, rule_version: output.rule_version, output, confidence: output.confidence, created_at: created,
      ai_explanation: L.source === 'tap' && i % 2 ? null : `${L.name} جی، آپ کا پہلا قدم «${output.recommended.stages[0].short_ur}» ہے۔ ${output.next_step_ur}` }).select('id').single(), 'pathway') as { id: string };

    const plan = buildPlan(output, { pathwayId: pw.id });
    const allMs = plan.quarters.flatMap((q) => q.milestones.map((m) => m.id));
    const progress = Object.fromEntries(allMs.slice(0, L.done).map((m, k) => [m, ago(Math.max(0, L.days - 3 - k * 3)).slice(0, 10)]));
    const content = { quarters: plan.quarters, weekly_step_ur: plan.weekly_step_ur, tips_ur: plan.tips_ur, honest_note_ur: plan.honest_note_ur };
    const reviewed = L.review ? { status: L.review, reviewed_by: fac, reviewed_at: ago(L.days - 2), review_note: L.review === 'overridden' ? 'طالبہ شام کو نہیں نکل سکتیں، صبح والا مرکز رکھا ہے۔' : 'پلان درست ہے، طالبہ سے فون پر بات ہو گئی۔' } : {};
    must(await db.from('plans').insert({ learner_id: id, pathway_id: pw.id, content, progress, needs_review: output.confidence === 'low' && !L.review, created_at: created, updated_at: ago(Math.max(0, L.days - 3)), ...reviewed }), 'plan');

    if (L.referral) {
      const c = must(await db.from('centres').select('name_ur').eq('id', L.referral.centre).single(), 'centre') as { name_ur: string };
      const code = `TB-${L.answers.district!.slice(0, 3).toUpperCase()}-D${String(101 + i)}`;
      const ref = must(await db.from('referrals').insert({ code, learner_id: id, centre_id: L.referral.centre, centre_name: c.name_ur, status: L.referral.status, via: L.assisted ? 'facilitator' : 'self',
        consent_followup: !!L.answers.consent_followup, next_followup_at: ['requested', 'contacted', 'not_yet'].includes(L.referral.status) ? dateAgo(-3 - i) : null,
        message: `السلام علیکم، میں ${L.name} ہوں۔ تعلیم برج سے آپ کا پتہ ملا ہے۔ داخلے کے بارے میں معلومات چاہیے۔ حوالہ: ${code}`, created_at: created, updated_at: ago(Math.max(0, L.days - 4)) }).select('id').single(), 'referral') as { id: string };
      const steps = L.referral.status === 'not_yet' ? ['requested', 'contacted', 'not_yet'] : FLOW.slice(0, FLOW.indexOf(L.referral.status) + 1);
      must(await db.from('referral_events').insert(steps.map((s, k) => ({ referral_id: ref.id, status: s, actor: k === 0 ? id : fac, created_at: ago(L.days - k * 2),
        note: s === 'not_yet' ? 'گھر والوں سے اجازت کا انتظار' : s === 'enrolled' ? 'کلاس شروع ہو گئی' : null }))), 'referral events');
    }
    if (L.assisted || L.review || i % 3 === 0) {
      must(await db.from('facilitator_notes').insert([
        { learner_id: id, facilitator_id: fac, note: 'پہلی ملاقات: طالبہ بہت پرجوش ہیں، بچوں کے اسکول کے وقت پڑھ سکتی ہیں۔', override_flag: false, created_at: ago(L.days - 1) },
        ...(L.review === 'overridden' ? [{ learner_id: id, facilitator_id: fac, note: 'پلان تبدیل: قریبی صبح والا مرکز چُنا (وجہ: شام کو باہر جانے کی اجازت نہیں)۔', override_flag: true, created_at: ago(L.days - 2) }] : []),
      ]), 'notes');
    }

    // usage events for the admin dashboard
    const sid = `demo-${i}`;
    ev(sid, null, 'intake_started', L.days, { source: L.source });
    if (L.source.startsWith('voice')) ev(sid, null, 'voice_story_used', L.days);
    ev(sid, id, 'intake_completed', L.days, { source: L.source });
    ev(sid, id, 'pathway_generated', L.days, { key: output.recommended.key, confidence: output.confidence, rule_version: output.rule_version });
    ev(sid, id, 'pathway_viewed', L.days);
    ev(sid, id, 'directory_viewed', L.days);
    if (L.referral) ev(sid, id, 'referral_created', L.days, { centre_type: 'nchd_office' });
    ev(sid, id, 'plan_viewed', Math.max(0, L.days - 3));
    if (i % 3 === 0) ev(sid, id, 'plan_downloaded', Math.max(0, L.days - 3));
    if (i % 2 === 0) ev(sid, id, 'video_played', Math.max(0, L.days - 5));
  }
  // guests who started but did not finish, and guests who only browsed
  for (let g = 0; g < 7; g++) {
    const d = 1 + g * 4;
    ev(`demo-guest-${g}`, null, 'intake_started', d, { source: g % 2 ? 'tap' : 'voice' });
    if (g % 3 === 0) ev(`demo-guest-${g}`, null, 'directory_viewed', d);
  }
  must(await db.from('events').insert(events), 'events');

  // ---- AI audit log ----
  const audit = [
    { feature: 'intake_free', model: 'openai/gpt-oss-120b', latency_ms: 2100, grounded: true, input: { text: 'میں نے پانچویں تک پڑھا ہے، بچے چھوٹے ہیں' }, output: { last_grade: 'primary', barriers: ['childcare'] }, user_id: learnerIds[0], d: 27 },
    { feature: 'explain', model: 'openai/gpt-oss-120b', latency_ms: 1800, grounded: true, input: { key: 'literacy' }, output: { text: 'آپ کا پہلا قدم خواندگی ہے۔' }, user_id: learnerIds[0], d: 27 },
    { feature: 'ask', model: 'openai/gpt-oss-20b', latency_ms: 2300, grounded: true, input: { q: 'کیا فیس دینی پڑے گی؟' }, output: { answer_ur: 'NCHD کے خواندگی مراکز مفت ہیں۔' }, grounding_sources: [{ id: 'faq-fee' }], user_id: learnerIds[1], d: 23 },
    { feature: 'ask', model: 'openai/gpt-oss-120b', latency_ms: 2600, grounded: false, refused: true, input: { q: 'لاہور کے کسی پرائیویٹ کالج کی فیس کتنی ہے؟' }, output: { reason: 'not_in_sources' }, user_id: learnerIds[1], d: 22 },
    { feature: 'plan', model: null, latency_ms: 40, fallback_used: true, input: { key: 'middle' }, output: { template: true }, user_id: learnerIds[2], d: 20 },
    { feature: 'message', model: 'openai/gpt-oss-120b', latency_ms: 1500, grounded: true, input: { centre: 'nchd-karachi' }, output: { text: 'السلام علیکم…' }, user_id: learnerIds[3], d: 16 },
    { feature: 'stt', model: 'whisper-large-v3', latency_ms: 1400, input: { seconds: 12 }, output: { chars: 64 }, user_id: learnerIds[6], d: 5 },
    { feature: 'explain', model: 'openai/gpt-oss-120b', latency_ms: 1900, grounded: true, input: { key: 'skill' }, output: { text: 'ہنر کورس آپ کے لیے اچھا ہے، اور ساتھ میٹرک بھی کر سکتی ہیں۔' }, user_id: learnerIds[4], d: 12, flagged_hallucination: true },
  ].map(({ d, ...a }, k) => ({ refused: false, fallback_used: false, flagged_hallucination: false, grounding_sources: null, grounded: null, ...a, session_id: `demo-ai-${k}`, prompt_version: 'p-2026-12-17.3', created_at: ago(d) }));
  must(await db.from('ai_audit_log').insert(audit), 'audit');

  // ---- unanswered questions ----
  must(await db.from('unanswered_questions').insert([
    { user_id: learnerIds[1], question: 'لاہور کے کسی پرائیویٹ کالج کی فیس کتنی ہے؟', district: 'lahore', status: 'open', created_at: ago(22) },
    { user_id: learnerIds[3], question: 'کیا مرکز میں بچوں کو ساتھ لا سکتی ہوں؟', district: 'karachi', status: 'open', created_at: ago(15) },
    { user_id: learnerIds[4], question: 'کمپیوٹر کورس کہاں ہوتا ہے؟', district: 'peshawar', status: 'answered', created_at: ago(11) },
    { user_id: learnerIds[6], question: 'کیا آن لائن کلاس بھی ہوتی ہے؟', district: 'islamabad', status: 'dismissed', created_at: ago(4) },
  ]), 'unanswered');

  // ---- help requests ----
  must(await db.from('help_requests').insert([
    { learner_id: learnerIds[5], display_name: LEARNERS[5].name, district: 'rawalpindi', reason: 'فارم بھرنے میں مدد چاہیے', status: 'open', created_at: ago(1) },
    { learner_id: null, display_name: 'مہمان', contact_phone: GUEST_PHONE, district: 'lahore', reason: 'قریبی مرکز کا پتہ نہیں مل رہا', status: 'open', created_at: ago(0, 8) },
    { learner_id: learnerIds[3], display_name: LEARNERS[3].name, district: 'karachi', reason: 'PIN بھول گئی', status: 'claimed', claimed_by: facOf(3), created_at: ago(6) },
    { learner_id: learnerIds[0], display_name: LEARNERS[0].name, district: 'rawalpindi', reason: 'داخلے کے کاغذات کے بارے میں سوال', status: 'closed', claimed_by: facOf(0), created_at: ago(25) },
  ]), 'help requests');

  console.log(`added: ${LEARNERS.length} demo learners, ${events.length} events, ${audit.length} AI log rows, 4 unanswered questions, 4 help requests`);
  console.log(`demo learner login: phone 0300-0000101 … 0300-0000120, PIN ${DEMO_PIN}`);
}

const args = process.argv.slice(2);
await clearDemo();
if (args.includes('--reset-stats')) await resetStats();
if (!args.includes('--clear')) await seed();
