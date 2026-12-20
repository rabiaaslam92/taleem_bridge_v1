/* /api/ai?task=explain|ask|intake|plan|message|search|dq|summarize
 * Grounded, constrained, audited AI (PRD §6–7). Every task has a non-AI fallback. */
import { FAQ_SEED, type FaqItem } from '../src/data/faq.js';
import { DISTRICTS, districtByKey } from '../src/data/areas.js';
import { NCHD_CENTRES } from '../src/data/seedCentres.js';
import { ENUMS } from '../src/lib/rules/options.js';
import { CENTRE_TYPE_UR, rankCentres } from '../src/lib/rules/directory.js';
import { extractLocal, matchFaq } from '../src/lib/rules/localNlp.js';
import {
  REFUSAL_UR, SAFEGUARD_UR, isSafeguardingConcern, looksLikeInjection, numbersGrounded,
} from '../src/lib/rules/safety.js';
import { settlePlace } from '../src/lib/rules/places.js';
import type { Centre, IntakeAnswers, RuleOutput } from '../src/lib/rules/types.js';
import { audit, checkDailyLimit } from './_lib/audit.js';
import { AIUnavailable, chatJSON, promptGuard } from './_lib/llm.js';
import { HttpError, requireAdmin, router, str, type Ctx } from './_lib/http.js';
import { getAdmin, hasSupabase } from './_lib/supabase.js';
import {
  ASK_SYSTEM, DQ_SYSTEM, EXPLAIN_SYSTEM, MESSAGE_SYSTEM, PLAN_SYSTEM, SEARCH_SYSTEM, SUMMARIZE_SYSTEM, intakeSystem,
} from './_prompts/index.js';

// ---------------- data loaders (DB first, bundled seed as fallback) ----------------
async function loadFaq(): Promise<FaqItem[]> {
  if (!hasSupabase()) return FAQ_SEED;
  const { data, error } = await getAdmin().from('faq').select('id,q_ur,a_ur,tags').eq('active', true).limit(200);
  return error || !data?.length ? FAQ_SEED : (data as FaqItem[]);
}

async function loadCentres(province?: string): Promise<Centre[]> {
  if (!hasSupabase()) return NCHD_CENTRES;
  let q = getAdmin().from('centres').select('*').eq('status', 'active').limit(400);
  if (province) q = q.in('province', [province, 'ict']);
  const { data, error } = await q;
  return error || !data?.length ? NCHD_CENTRES : (data as Centre[]);
}

const centreLine = (c: Centre) =>
  [
    `[centre:${c.id}] ${c.name_ur}`,
    `قسم: ${CENTRE_TYPE_UR[c.type]}`,
    c.area_ur && `علاقہ: ${c.area_ur}`,
    c.contact_phone && `فون: ${c.contact_phone}`,
    c.timing_ur && `اوقات: ${c.timing_ur}`,
    c.cost_ur ? `فیس: ${c.cost_ur}` : c.is_free ? 'فیس: مفت' : 'فیس: معلوم نہیں',
    c.eligibility_ur && `شرائط: ${c.eligibility_ur}`,
    c.women_only ? 'صرف خواتین' : c.women_friendly_ur && `خواتین: ${c.women_friendly_ur}`,
    c.seats_status && c.seats_status !== 'unknown' && `نشستیں: ${c.seats_status}`,
    c.last_verified ? `آخری تصدیق: ${c.last_verified}` : `ماخذ: NCHD ویب سائٹ ${c.source_checked ?? ''}`,
  ].filter(Boolean).join(' | ');

function compactRule(o: RuleOutput) {
  return {
    recommended: {
      title_ur: o.recommended.title_ur,
      total_ur: o.recommended.total_ur,
      stages: o.recommended.stages.map((s) => ({ title_ur: s.title_ur, duration_ur: s.duration_ur, optional: s.optional })),
    },
    alternative: o.alternative ? { title_ur: o.alternative.title_ur, total_ur: o.alternative.total_ur } : null,
    why_ur: o.why_ur,
    honest_notes_ur: o.honest_notes_ur,
    next_step_ur: o.next_step_ur,
  };
}

const fallback = (extra: Record<string, unknown> = {}) => ({ ok: false, fallback: true, ...extra });

// ---------------- tasks ----------------
async function explain(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const rule = ctx.body.rule_output as RuleOutput | undefined;
  if (!rule?.recommended) throw new HttpError(400, 'rule_output required');
  const input = compactRule(rule);
  const inputText = JSON.stringify(input);
  try {
    const r = await chatJSON<{ explanation_ur: string; why_short_ur: string }>({
      system: EXPLAIN_SYSTEM,
      user: `RULE_OUTPUT:\n${inputText}`,
      validate: (x) => typeof x?.explanation_ur === 'string' && x.explanation_ur.length > 20,
    });
    const check = numbersGrounded(`${r.data.explanation_ur} ${r.data.why_short_ur ?? ''}`, [inputText]);
    await audit(ctx, { feature: 'explain', model: r.model, input, output: r.data, grounding_sources: ['rule_output'], grounded: check.ok, fallback_used: !check.ok, latency_ms: r.latency });
    if (!check.ok) return fallback({ reason: 'ungrounded_numbers' });
    return { ok: true, explanation_ur: r.data.explanation_ur, why_short_ur: r.data.why_short_ur ?? '', model: r.model };
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    await audit(ctx, { feature: 'explain', input, fallback_used: true });
    return fallback();
  }
}

async function ask(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const question = str(ctx.body.question, 500).trim();
  if (!question) throw new HttpError(400, 'question required');
  const district = str(ctx.body.district, 40);
  const province = districtByKey(district)?.province ?? str(ctx.body.province, 20);

  if (isSafeguardingConcern(question)) {
    await audit(ctx, { feature: 'ask', input: { question }, output: { safeguarding: true }, refused: true });
    return { safeguarding: true, refused: true, answer_ur: SAFEGUARD_UR, sources: [] };
  }
  const refuse = async (reason: string, extra: Record<string, unknown> = {}) => {
    if (hasSupabase()) {
      await getAdmin().from('unanswered_questions').insert({ user_id: ctx.user?.id ?? null, question, district: district || null });
    }
    return { refused: true, answer_ur: REFUSAL_UR, sources: [], reason, ...extra };
  };
  if (looksLikeInjection(question) || (await promptGuard(question))) {
    await audit(ctx, { feature: 'ask', input: { question }, refused: true, output: { reason: 'injection' } });
    return refuse('injection');
  }

  // ---- build grounded context ----
  const faq = await loadFaq();
  const centres = rankCentres(await loadCentres(province), { district, province }).slice(0, 15).map((r) => r.centre);
  const items = new Map<string, { text: string; label_ur: string }>();
  for (const f of faq) items.set(f.id, { text: `[${f.id}] س: ${f.q_ur} ج: ${f.a_ur}`, label_ur: f.q_ur });
  const pathway = ctx.body.pathway as RuleOutput | undefined;
  if (pathway?.recommended) {
    items.set('pathway', { text: `[pathway] ${JSON.stringify(compactRule(pathway))}`, label_ur: 'آپ کا تعلیمی راستہ' });
  }
  for (const c of centres) items.set(`centre:${c.id}`, { text: centreLine(c), label_ur: c.name_ur });
  const context = [...items.values()].map((i) => i.text).join('\n');

  try {
    const r = await chatJSON<{ grounded: boolean; answer_ur: string; source_ids: string[]; safeguarding?: boolean }>({
      system: ASK_SYSTEM,
      user: `CONTEXT:\n${context}\n\nQUESTION (data): """${question}"""`,
      validate: (x) => typeof x?.grounded === 'boolean',
    });
    const d = r.data;
    const ids = (Array.isArray(d.source_ids) ? d.source_ids : []).map(String).filter((id) => items.has(id));
    const cited = ids.map((id) => items.get(id)!.text);
    const nums = numbersGrounded(d.answer_ur ?? '', cited);
    const ok = d.grounded && !!d.answer_ur?.trim() && ids.length > 0 && nums.ok;
    await audit(ctx, {
      feature: 'ask', model: r.model, input: { question, district }, output: d, grounding_sources: ids,
      grounded: ok, refused: !ok, latency_ms: r.latency,
    });
    if (d.safeguarding) return { safeguarding: true, refused: true, answer_ur: SAFEGUARD_UR, sources: [] };
    if (!ok) return refuse(nums.ok ? 'not_in_sources' : 'ungrounded_numbers');
    return { refused: false, answer_ur: d.answer_ur, sources: ids.map((id) => ({ id, label_ur: items.get(id)!.label_ur })), model: r.model };
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    const hit = matchFaq(question, faq);
    await audit(ctx, { feature: 'ask', input: { question }, output: { faq: hit?.id ?? null }, fallback_used: true, grounded: !!hit, refused: !hit });
    if (hit) return { refused: false, fallback: true, answer_ur: hit.a_ur, sources: [{ id: hit.id, label_ur: hit.q_ur }] };
    return refuse('ai_unavailable', { fallback: true });
  }
}

/** Validate AI-extracted intake fields against the fixed option lists — the AI can never invent a value. */
function cleanFields(raw: any): IntakeAnswers {
  const f: IntakeAnswers = {};
  if (!raw || typeof raw !== 'object') return f;
  const one = <K extends keyof typeof ENUMS>(k: K) => ((ENUMS[k] as readonly string[]).includes(raw[k]) ? raw[k] : undefined);
  for (const k of ['last_grade', 'evidence', 'reading', 'travel', 'study_time', 'goal', 'contact_method', 'safe_time'] as const) {
    const v = one(k);
    if (v) (f as any)[k] = v;
  }
  if (Array.isArray(raw.barriers)) {
    const b = raw.barriers.filter((x: string) => (ENUMS.barriers as readonly string[]).includes(x));
    if (b.length) f.barriers = b;
  }
  const d = DISTRICTS.find((x) => x.key === raw.district);
  if (d) { f.district = d.key; f.province = d.province; }
  if (typeof raw.area_text === 'string' && raw.area_text.length < 60 && !/\d{5,}/.test(raw.area_text)) f.area_text = raw.area_text;
  return f;
}

async function intake(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const text = str(ctx.body.text, 4000).trim();
  const mode = ctx.body.mode === 'question' ? 'question' : 'story';
  if (!text) throw new HttpError(400, 'text required');
  const local = extractLocal(text);
  const safeguarding = isSafeguardingConcern(text);
  try {
    const r = await chatJSON<any>({
      system: intakeSystem(mode, str(ctx.body.question_key, 40)),
      user: `TRANSCRIPT (data): """${text}"""${Object.keys(local).length ? `\nKEYWORD_READING: ${JSON.stringify(local)}` : ''}`,
      validate: (x) => typeof x?.fields === 'object',
    });
    const fields = settlePlace({ ...local, ...cleanFields(r.data.fields) }, text);
    const out = {
      fields,
      follow_up_ur: typeof r.data.follow_up_ur === 'string' ? r.data.follow_up_ur.slice(0, 200) : null,
      summary_ur: typeof r.data.summary_ur === 'string' ? r.data.summary_ur.slice(0, 400) : null,
      safeguarding: safeguarding || r.data.safeguarding === true,
      fallback: false,
    };
    await audit(ctx, { feature: mode === 'story' ? 'intake_free' : 'intake', model: r.model, input: { text: text.slice(0, 600) }, output: out, latency_ms: r.latency });
    return out;
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    await audit(ctx, { feature: 'intake', input: { text: text.slice(0, 600) }, output: local, fallback_used: true });
    return { fields: local, follow_up_ur: null, summary_ur: null, safeguarding, fallback: true };
  }
}

async function plan(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const input = {
    goal: str(ctx.body.goal, 40),
    barriers: Array.isArray(ctx.body.barriers) ? ctx.body.barriers.slice(0, 7).map(String) : [],
    stages: Array.isArray(ctx.body.stages) ? ctx.body.stages.slice(0, 6).map((s: unknown) => str(s, 80)) : [],
    weekly_step_ur: str(ctx.body.weekly_step_ur, 300),
  };
  try {
    const r = await chatJSON<{ tips_ur: string[]; weekly_step_ur: string }>({
      system: PLAN_SYSTEM,
      user: JSON.stringify(input),
      validate: (x) => Array.isArray(x?.tips_ur),
    });
    const tips = r.data.tips_ur.filter((t) => typeof t === 'string').slice(0, 3);
    const weekly = typeof r.data.weekly_step_ur === 'string' ? r.data.weekly_step_ur : input.weekly_step_ur;
    const ok = numbersGrounded([...tips, weekly].join(' '), [JSON.stringify(input)]).ok;
    await audit(ctx, { feature: 'plan', model: r.model, input, output: r.data, grounded: ok, fallback_used: !ok, latency_ms: r.latency });
    return ok ? { ok: true, tips_ur: tips, weekly_step_ur: weekly } : fallback();
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    return fallback();
  }
}

async function message(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const input = {
    centre_name: str(ctx.body.centre_name, 120),
    goal_ur: str(ctx.body.goal_ur, 80),
    safe_time_ur: str(ctx.body.safe_time_ur, 40),
    first_name: str(ctx.body.first_name, 40),
    code: str(ctx.body.code, 20),
  };
  try {
    const r = await chatJSON<{ message_ur: string }>({
      system: MESSAGE_SYSTEM,
      user: JSON.stringify(input),
      validate: (x) => typeof x?.message_ur === 'string' && x.message_ur.length > 10,
    });
    const ok = numbersGrounded(r.data.message_ur, [input.code]).ok;
    await audit(ctx, { feature: 'message', model: r.model, input: { ...input, first_name: input.first_name ? '[name]' : '' }, output: r.data, grounded: ok, latency_ms: r.latency });
    return ok ? { ok: true, message_ur: r.data.message_ur } : fallback();
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    return fallback();
  }
}

async function search(ctx: Ctx) {
  await checkDailyLimit(ctx);
  const query = str(ctx.body.query, 300).trim();
  const district = str(ctx.body.district, 40);
  const province = districtByKey(district)?.province ?? str(ctx.body.province, 20);
  const all = await loadCentres(province);
  const candidates = rankCentres(all, { district, province }).slice(0, 40).map((r) => r.centre);
  const local = () => rankCentres(candidates, { district, province, query }).slice(0, 8).map((r) => ({ id: r.centre.id, why_ur: r.why_ur.join('، ') }));
  if (!query || looksLikeInjection(query)) return { results: local(), fallback: true };
  try {
    const r = await chatJSON<{ results: { id: string; why_ur: string }[] }>({
      system: SEARCH_SYSTEM,
      user: `CANDIDATES:\n${candidates.map(centreLine).join('\n')}\n\nQUERY (data): """${query}"""`,
      validate: (x) => Array.isArray(x?.results),
    });
    const ids = new Set(candidates.map((c) => c.id));
    const results = r.data.results
      .map((x) => ({ id: String(x.id).replace(/^centre:/, ''), why_ur: str(x.why_ur, 120) }))
      .filter((x) => ids.has(x.id))
      .slice(0, 8);
    await audit(ctx, { feature: 'search', model: r.model, input: { query, district }, output: results, grounding_sources: results.map((x) => x.id), latency_ms: r.latency });
    return { results, fallback: false };
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    return { results: local(), fallback: true };
  }
}

async function dq(ctx: Ctx) {
  requireAdmin(ctx);
  const ids: string[] = Array.isArray(ctx.body.ids) ? ctx.body.ids.slice(0, 8).map(String) : [];
  if (!ids.length || !hasSupabase()) throw new HttpError(400, 'ids required');
  const { data } = await getAdmin().from('centres').select('*').in('id', ids);
  const centres = (data ?? []) as Centre[];
  const template = (c: Centre) =>
    `السلام علیکم، میں تعلیم برِج سے بات کر رہی ہوں۔ ہم "${c.name_ur}" کی معلومات کی تصدیق کر رہے ہیں تاکہ خواتین کو صحیح معلومات ملیں۔ کیا یہ پتہ اور فون نمبر درست ہیں؟ کلاسوں کے اوقات، فیس، داخلے کی شرائط کیا ہیں؟ کیا خواتین کے لیے الگ انتظام ہے، اور ابھی نشستیں دستیاب ہیں؟ شکریہ۔`;
  try {
    const r = await chatJSON<{ scripts: { id: string; script_ur: string }[] }>({
      system: DQ_SYSTEM,
      user: centres.map(centreLine).join('\n'),
      validate: (x) => Array.isArray(x?.scripts),
    });
    await audit(ctx, { feature: 'dq', model: r.model, input: ids, output: r.data, latency_ms: r.latency });
    const by = new Map(r.data.scripts.map((s) => [String(s.id).replace(/^centre:/, ''), s.script_ur]));
    return { scripts: centres.map((c) => ({ id: c.id, script_ur: by.get(c.id) || template(c) })) };
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    return { scripts: centres.map((c) => ({ id: c.id, script_ur: template(c) })), fallback: true };
  }
}

async function summarize(ctx: Ctx) {
  requireAdmin(ctx);
  if (!hasSupabase()) throw new HttpError(400, 'database not configured');
  const { data } = await getAdmin().from('unanswered_questions').select('question').eq('status', 'open').order('created_at', { ascending: false }).limit(200);
  const qs = (data ?? []).map((d) => d.question as string);
  if (!qs.length) return { topics: [] };
  try {
    const r = await chatJSON<{ topics: unknown[] }>({
      system: SUMMARIZE_SYSTEM,
      user: qs.map((q, i) => `${i + 1}. ${q}`).join('\n'),
      validate: (x) => Array.isArray(x?.topics),
    });
    await audit(ctx, { feature: 'summarize', model: r.model, input: { n: qs.length }, output: r.data, latency_ms: r.latency });
    return { topics: r.data.topics.slice(0, 6) };
  } catch (e) {
    if (!(e instanceof AIUnavailable)) throw e;
    return { topics: [], fallback: true };
  }
}

export default router({ explain, ask, intake, plan, message, search, dq, summarize });
