/* Learner actions. The local store is the source of truth on the device; registered / assisted
 * sessions are mirrored to Supabase through the offline queue. Guests stay 100% on-device. */
import { useApp, type LocalReferral } from '../store/app';
import { api } from './api';
import { decide } from './rules/engine';
import { GOAL_OPTIONS, SAFE_TIME_OPTIONS, labelOf } from './rules/options';
import { buildPlan, newId } from './rules/plan';
import type { Plan, ReferralStatus, RuleOutput } from './rules/types';
import { enqueue } from './sync';
import { supabase } from './supabase';
import { useAuth } from '../store/auth';

const S = () => useApp.getState();
const online = () => S().mode !== 'guest' && !!S().learnerId && !!supabase;

export function logEvent(event: string, props: Record<string, unknown> = {}) {
  if (!supabase || S().adult === false) return; // under 18: nothing is recorded
  enqueue({
    table: 'events',
    kind: 'insert',
    row: { session_id: S().sessionId, user_id: S().mode === 'learner' ? S().learnerId : null, event, props },
  });
}

export function saveConsent(c: { data_use: boolean; ai_processing: boolean; referral: boolean; followup: boolean }) {
  S().set({ consent: { ...c, at: new Date().toISOString() } });
  if (online()) enqueue({ table: 'consents', kind: 'insert', row: { id: newId(), learner_id: S().learnerId, ...c } });
}

export function startIntake(source: 'tap' | 'voice_free' = 'tap') {
  const st = S();
  if (!st.intakeId) st.set({ intakeId: newId(), intakeSource: st.mode === 'assisted' ? 'facilitator' : source });
  else if (source === 'voice_free') st.set({ intakeSource: 'voice_free' });
  logEvent('intake_started', { source });
}

function pushIntake(completed: boolean) {
  const st = S();
  if (!online() || !st.intakeId) return;
  const { own_words: _o, ...answers } = st.answers; // data minimisation: raw speech is not stored
  enqueue({
    table: 'intakes',
    kind: 'upsert',
    row: {
      id: st.intakeId,
      learner_id: st.learnerId,
      answers,
      source: st.intakeSource,
      completed_at: completed ? new Date().toISOString() : null,
      created_by: useAuth.getState().userId ?? null,
    },
  });
}

/** Confirm summary -> run rules -> build plan -> save -> ask AI to explain (async). */
export function computePathway(): RuleOutput {
  const st = S();
  if (!st.intakeId) st.set({ intakeId: newId() });
  pushIntake(true);
  logEvent('intake_completed', { source: S().intakeSource });

  const output = decide(S().answers);
  const pathwayId = newId();
  const plan = buildPlan(output, { pathwayId });
  S().set({ pathway: { id: pathwayId, output, explanation: null, created_at: new Date().toISOString() }, plan });
  logEvent('pathway_generated', { key: output.recommended.key, confidence: output.confidence, rule_version: output.rule_version });

  if (online()) {
    enqueue({
      table: 'pathway_outputs',
      kind: 'upsert',
      row: { id: pathwayId, learner_id: S().learnerId, intake_id: S().intakeId, rule_version: output.rule_version, output, confidence: output.confidence },
    });
    pushPlan(plan, true, output.confidence === 'low');
  }
  return output;
}

function pushPlan(plan: Plan, isNew: boolean, needsReview = false) {
  if (!online()) return;
  const content = { quarters: plan.quarters, weekly_step_ur: plan.weekly_step_ur, tips_ur: plan.tips_ur, honest_note_ur: plan.honest_note_ur };
  if (isNew) {
    enqueue({ table: 'plans', kind: 'upsert', row: { id: plan.id, learner_id: S().learnerId, pathway_id: plan.pathway_id, content, progress: plan.progress, needs_review: needsReview } });
  } else {
    enqueue({ table: 'plans', kind: 'update', row: { content, progress: plan.progress }, match: { id: plan.id } });
  }
}

/** Template explanation used whenever AI is off, slow, or ungrounded. */
export function templateExplanation(o: RuleOutput): { text: string; why: string } {
  const stages = o.recommended.stages
    .filter((s) => !s.optional)
    .map((s, i) => `${['پہلا', 'دوسرا', 'تیسرا', 'چوتھا', 'پانچواں'][i] ?? ''} مرحلہ: ${s.title_ur}، ${s.duration_ur}۔`)
    .join(' ');
  const opt = o.recommended.stages.find((s) => s.optional);
  return {
    text: `${o.why_ur.join(' ')} ${stages}${opt ? ` ساتھ ساتھ چاہیں تو ${opt.title_ur} بھی کر سکتی ہیں۔` : ''} ${o.next_step_ur}`,
    why: o.why_ur.join(' '),
  };
}

export async function explainPathway(): Promise<void> {
  const st = S();
  const p = st.pathway;
  if (!p || p.explanation) return;
  const allowAI = st.consent?.ai_processing !== false;
  let exp = { ...templateExplanation(p.output), model: 'template' } as { text: string; why: string; model?: string };
  if (allowAI) {
    try {
      const r = await api<{ ok: boolean; explanation_ur?: string; why_short_ur?: string; model?: string }>('ai', 'explain', { rule_output: p.output }, 26000);
      if (r.ok && r.explanation_ur) exp = { text: r.explanation_ur, why: r.why_short_ur || exp.why, model: r.model };
    } catch { /* template fallback */ }
  }
  if (S().pathway?.id !== p.id) return;
  S().set({ pathway: { ...p, explanation: exp } });
  if (online()) enqueue({ table: 'pathway_outputs', kind: 'update', row: { ai_explanation: exp.text }, match: { id: p.id } });

  // personalise plan tips (optional, AI) — rules remain the source of truth
  if (allowAI && st.plan && st.plan.tips_ur.length) {
    try {
      const r = await api<{ ok: boolean; tips_ur?: string[]; weekly_step_ur?: string }>('ai', 'plan', {
        goal: st.answers.goal,
        barriers: st.answers.barriers ?? [],
        stages: p.output.recommended.stages.map((s) => s.short_ur),
        weekly_step_ur: st.plan.weekly_step_ur,
      });
      const plan = S().plan;
      if (r.ok && r.tips_ur?.length && plan) {
        const np = { ...plan, tips_ur: [...plan.tips_ur, ...r.tips_ur].slice(0, 6) };
        S().set({ plan: np });
        pushPlan(np, false);
      }
    } catch { /* keep rule tips */ }
  }
}

export function toggleMilestone(mid: string) {
  const plan = S().plan;
  if (!plan) return;
  const progress = { ...plan.progress };
  if (progress[mid]) delete progress[mid];
  else progress[mid] = new Date().toISOString();
  const np = { ...plan, progress, updated_at: new Date().toISOString() };
  S().set({ plan: np });
  pushPlan(np, false);
}

const CODE_CHARS = 'ACDEFHJKLMNPRTUVWXY3479';
export function referralCode(district?: string) {
  const d = (district ?? 'PK').slice(0, 3).toUpperCase();
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return `TB-${d}-${s}`;
}

export function createReferral(c: { id: string; name_ur: string; contact_phone?: string | null }, via: 'self' | 'facilitator' = 'self'): LocalReferral {
  const st = S();
  const existing = st.referrals.find((r) => r.centre_id === c.id);
  if (existing) return existing;
  const now = new Date().toISOString();
  const r: LocalReferral = {
    id: newId(),
    code: referralCode(st.answers.district),
    centre_id: c.id,
    centre_name: c.name_ur,
    centre_phone: c.contact_phone ?? null,
    status: 'requested',
    consent_followup: !!st.consent?.followup && st.answers.consent_followup !== false,
    created_at: now,
    updated_at: now,
  };
  st.set({ referrals: [r, ...st.referrals] });
  logEvent('referral_created', { centre_type: c.id.startsWith('nchd') ? 'nchd_office' : 'centre' });
  if (online()) {
    enqueue({
      table: 'referrals',
      kind: 'upsert',
      row: { id: r.id, code: r.code, learner_id: st.learnerId, centre_id: c.id, centre_name: c.name_ur, status: r.status, via: st.mode === 'assisted' ? 'facilitator' : via, consent_followup: r.consent_followup },
    });
  }
  return r;
}

export function updateReferral(id: string, patch: Partial<Pick<LocalReferral, 'status' | 'message' | 'consent_followup'>>) {
  const st = S();
  st.set({ referrals: st.referrals.map((r) => (r.id === id ? { ...r, ...patch, updated_at: new Date().toISOString() } : r)) });
  if (patch.status) logEvent('referral_status', { status: patch.status });
  if (online()) {
    enqueue({ table: 'referrals', kind: 'update', row: { ...patch, updated_at: new Date().toISOString() }, match: { id } });
    if (patch.status) enqueue({ table: 'referral_events', kind: 'insert', row: { referral_id: id, status: patch.status as ReferralStatus } });
  }
}

export async function draftMessage(r: LocalReferral): Promise<string> {
  const st = S();
  const goal = labelOf(GOAL_OPTIONS, st.answers.goal) || 'تعلیم';
  const time = labelOf(SAFE_TIME_OPTIONS, st.answers.safe_time);
  const template = `السلام علیکم۔ میں ${goal} کے لیے آپ کے مرکز میں داخلے کے بارے میں معلومات لینا چاہتی ہوں۔ براہ کرم کلاسوں کے اوقات اور داخلے کی شرائط بتا دیں۔${time ? ` مجھ سے ${time} کے وقت رابطہ کرنا آسان ہے۔` : ''} میرا حوالہ نمبر ${r.code} ہے۔ شکریہ۔`;
  if (st.consent?.ai_processing === false) return template;
  try {
    const out = await api<{ ok: boolean; message_ur?: string }>('ai', 'message', {
      centre_name: r.centre_name, goal_ur: goal, safe_time_ur: time, first_name: st.learnerName ?? '', code: r.code,
    }, 20000);
    return out.ok && out.message_ur ? out.message_ur : template;
  } catch {
    return template;
  }
}

/** Upload a guest's on-device progress after she registers ("save my plan"). */
export function migrateGuestTo(learnerId: string, name: string | null) {
  const st = S();
  st.set({ mode: 'learner', learnerId, learnerName: name });
  if (st.consent) enqueue({ table: 'consents', kind: 'insert', row: { id: newId(), learner_id: learnerId, data_use: st.consent.data_use, ai_processing: st.consent.ai_processing, referral: st.consent.referral, followup: st.consent.followup } });
  if (st.intakeId && Object.keys(st.answers).length) pushIntake(!!st.pathway);
  if (st.pathway) {
    enqueue({ table: 'pathway_outputs', kind: 'upsert', row: { id: st.pathway.id, learner_id: learnerId, intake_id: st.intakeId, rule_version: st.pathway.output.rule_version, output: st.pathway.output, ai_explanation: st.pathway.explanation?.text ?? null, confidence: st.pathway.output.confidence } });
  }
  if (st.plan) pushPlan(st.plan, true, st.pathway?.output.confidence === 'low');
  for (const r of st.referrals) {
    enqueue({ table: 'referrals', kind: 'upsert', row: { id: r.id, code: r.code, learner_id: learnerId, centre_id: r.centre_id.startsWith('nchd') || r.centre_id.startsWith('c-') ? r.centre_id : null, centre_name: r.centre_name, status: r.status, consent_followup: r.consent_followup } });
  }
}

/** Load the latest saved state of a registered learner (new device / after login). */
export async function hydrateLearner(learnerId: string, mode: 'learner' | 'assisted' = 'learner'): Promise<boolean> {
  if (!supabase) return false;
  const [{ data: prof }, { data: intake }, { data: pw }, { data: plan }, { data: refs }, { data: consent }] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', learnerId).maybeSingle(),
    supabase.from('intakes').select('*').eq('learner_id', learnerId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('pathway_outputs').select('*').eq('learner_id', learnerId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('plans').select('*').eq('learner_id', learnerId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    supabase.from('referrals').select('*, centres(contact_phone)').eq('learner_id', learnerId).order('created_at', { ascending: false }),
    supabase.from('consents').select('*').eq('learner_id', learnerId).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const st = S();
  st.resetLearner(mode, learnerId, prof?.display_name ?? null);
  st.set({
    consent: consent ? { data_use: consent.data_use, ai_processing: consent.ai_processing, referral: consent.referral, followup: consent.followup, at: consent.created_at } : null,
    adult: consent ? true : null,
    intakeId: intake?.id ?? null,
    answers: intake?.answers ?? {},
    pathway: pw ? { id: pw.id, output: pw.output, explanation: pw.ai_explanation ? { text: pw.ai_explanation, why: (pw.output as RuleOutput).why_ur.join(' ') } : null, created_at: pw.created_at } : null,
    plan: plan
      ? { id: plan.id, pathway_id: plan.pathway_id, created_at: plan.created_at, updated_at: plan.updated_at, ...plan.content, status: plan.status, review_note: plan.review_note, progress: plan.progress ?? {} }
      : null,
    referrals: (refs ?? []).map((r: any) => ({
      id: r.id, code: r.code, centre_id: r.centre_id ?? '', centre_name: r.centre_name ?? '', centre_phone: r.centres?.contact_phone ?? null,
      status: r.status, consent_followup: r.consent_followup, message: r.message ?? undefined, created_at: r.created_at, updated_at: r.updated_at,
    })),
  });
  return !!pw;
}
