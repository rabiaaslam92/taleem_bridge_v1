/* /api/account?task=delete — "میرا ڈیٹا ختم کریں" (PRD §9). Hard-deletes the learner and every row
 * that belongs to her (ON DELETE CASCADE). AI audit rows are kept but anonymised (user_id -> null). */
import { HttpError, requireUser, router, str, type Ctx } from './_lib/http.js';
import { getAdmin, hasSupabase } from './_lib/supabase.js';

async function del(ctx: Ctx) {
  if (!hasSupabase()) throw new HttpError(503, 'database not configured');
  const me = requireUser(ctx);
  // a learner deletes herself; an admin may delete a learner on request
  const target = me.role === 'admin' && ctx.body.learner_id ? str(ctx.body.learner_id, 64) : me.id;
  const admin = getAdmin();
  const { data: p } = await admin.from('profiles').select('role').eq('id', target).maybeSingle();
  if (target !== me.id && p?.role !== 'learner') throw new HttpError(403, 'only learner accounts');
  await admin.from('ai_audit_log').update({ user_id: null, input: null }).eq('user_id', target);
  await admin.from('unanswered_questions').update({ user_id: null }).eq('user_id', target);
  await admin.from('events').update({ user_id: null }).eq('user_id', target);
  const { error } = await admin.auth.admin.deleteUser(target);
  if (error) throw error;
  return { ok: true };
}

export default router({ delete: del });
