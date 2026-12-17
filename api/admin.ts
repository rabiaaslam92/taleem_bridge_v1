/* /api/admin?task=users|create-staff|update-user|assign|claim-help  (service-role operations) */
import { HttpError, requireAdmin, requireStaff, router, str, type Ctx } from './_lib/http.js';
import { getAdmin, hasSupabase } from './_lib/supabase.js';

function need() {
  if (!hasSupabase()) throw new HttpError(503, 'database not configured', { code: 'not_configured' });
}

/** Staff list with emails (emails live in auth.users, not readable from the browser). */
async function users(ctx: Ctx) {
  need();
  requireAdmin(ctx);
  const admin = getAdmin();
  const { data: profiles } = await admin.from('profiles').select('id,role,display_name,is_active,created_at').in('role', ['facilitator', 'admin']);
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const emails = new Map((list?.users ?? []).map((u) => [u.id, u.email]));
  const { data: counts } = await admin.from('profiles').select('assigned_facilitator').eq('role', 'learner').not('assigned_facilitator', 'is', null);
  const n = new Map<string, number>();
  for (const c of counts ?? []) n.set(c.assigned_facilitator as string, (n.get(c.assigned_facilitator as string) ?? 0) + 1);
  return {
    staff: (profiles ?? []).map((p) => ({ ...p, email: emails.get(p.id) ?? null, learners: n.get(p.id) ?? 0 })),
  };
}

async function createStaff(ctx: Ctx) {
  need();
  requireAdmin(ctx);
  const email = str(ctx.body.email, 120).trim().toLowerCase();
  const password = str(ctx.body.password, 72);
  const role = ctx.body.role === 'admin' ? 'admin' : 'facilitator';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'invalid email');
  if (password.length < 8) throw new HttpError(400, 'password too short');
  const admin = getAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { kind: 'staff' } });
  if (error || !data.user) throw new HttpError(400, error?.message ?? 'create failed');
  await admin.from('profiles').upsert({ id: data.user.id, role, display_name: str(ctx.body.display_name, 60) || null, district: str(ctx.body.district, 40) || null });
  return { id: data.user.id };
}

async function updateUser(ctx: Ctx) {
  need();
  const me = requireAdmin(ctx);
  const id = str(ctx.body.user_id, 64);
  if (id === me.id && (ctx.body.role !== undefined || ctx.body.is_active === false)) throw new HttpError(400, 'cannot change your own role');
  const patch: Record<string, unknown> = {};
  if (['learner', 'facilitator', 'admin'].includes(ctx.body.role)) patch.role = ctx.body.role;
  if (typeof ctx.body.is_active === 'boolean') patch.is_active = ctx.body.is_active;
  if (!Object.keys(patch).length) throw new HttpError(400, 'nothing to update');
  const { error } = await getAdmin().from('profiles').update(patch).eq('id', id);
  if (error) throw error;
  return { ok: true };
}

async function assign(ctx: Ctx) {
  need();
  requireAdmin(ctx);
  const { error } = await getAdmin()
    .from('profiles')
    .update({ assigned_facilitator: str(ctx.body.facilitator_id, 64) || null })
    .eq('id', str(ctx.body.learner_id, 64))
    .eq('role', 'learner');
  if (error) throw error;
  return { ok: true };
}

/** A facilitator takes a help request; a registered learner gets assigned to her. */
async function claimHelp(ctx: Ctx) {
  need();
  const staff = requireStaff(ctx);
  const admin = getAdmin();
  const { data: hr } = await admin.from('help_requests').select('*').eq('id', str(ctx.body.id, 64)).maybeSingle();
  if (!hr) throw new HttpError(404, 'not found');
  if (hr.status !== 'open' && staff.role !== 'admin') throw new HttpError(409, 'already claimed');
  await admin.from('help_requests').update({ status: 'claimed', claimed_by: staff.id }).eq('id', hr.id);
  if (hr.learner_id) {
    const { data: p } = await admin.from('profiles').select('assigned_facilitator').eq('id', hr.learner_id).maybeSingle();
    if (!p?.assigned_facilitator || staff.role === 'admin') {
      await admin.from('profiles').update({ assigned_facilitator: staff.id }).eq('id', hr.learner_id);
    }
  }
  return { ok: true, learner_id: hr.learner_id };
}

export default router({ users, 'create-staff': createStaff, 'update-user': updateUser, assign, 'claim-help': claimHelp });
