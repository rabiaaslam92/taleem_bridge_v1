import { PROMPT_VERSION } from '../_prompts/index.js';
import type { Ctx } from './http.js';
import { HttpError } from './http.js';
import { getAdmin, hasSupabase } from './supabase.js';

export interface AuditEntry {
  feature: string;
  model?: string | null;
  input?: unknown;
  output?: unknown;
  grounding_sources?: unknown;
  grounded?: boolean | null;
  refused?: boolean;
  fallback_used?: boolean;
  latency_ms?: number;
}

/** Store every AI call (PRD §7 audit log). Never throws. */
export async function audit(ctx: Ctx, e: AuditEntry): Promise<void> {
  if (!hasSupabase()) return;
  try {
    await getAdmin().from('ai_audit_log').insert({
      user_id: ctx.user?.id ?? null,
      session_id: ctx.sessionId || null,
      prompt_version: PROMPT_VERSION,
      ...e,
    });
  } catch (err) {
    console.warn('[audit] failed', (err as Error).message);
  }
}

// ---- simple daily limit to protect the free Groq quota ----
const mem = new Map<string, { day: string; n: number }>();

export async function checkDailyLimit(ctx: Ctx): Promise<void> {
  const limit = Number(process.env.AI_DAILY_LIMIT || 40);
  if (ctx.user && ctx.user.role !== 'learner') return; // staff unlimited
  const key = ctx.user?.id ?? (ctx.sessionId || ctx.ip || 'anon');
  const day = new Date().toISOString().slice(0, 10);
  if (hasSupabase() && ctx.user) {
    const { count } = await getAdmin()
      .from('ai_audit_log')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', ctx.user.id)
      .gte('created_at', `${day}T00:00:00Z`);
    if ((count ?? 0) >= limit) throw new HttpError(429, 'daily limit', { code: 'daily_limit' });
    return;
  }
  const cur = mem.get(key);
  const n = cur && cur.day === day ? cur.n + 1 : 1;
  mem.set(key, { day, n });
  if (n > limit) throw new HttpError(429, 'daily limit', { code: 'daily_limit' });
}
