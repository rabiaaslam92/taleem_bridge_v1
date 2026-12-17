import { randomUUID } from 'node:crypto';
/* /api/auth?task=register|login|reset|link  — learner phone + 4-digit PIN (free, no SMS).
 * Facilitators/admins log in with email + password directly through Supabase Auth. */
import { HttpError, requireStaff, router, str, type Ctx } from './_lib/http.js';
import { learnerEmail, learnerPassword, normalizePhone, phoneHash, validPin } from './_lib/pin.js';
import { getAdmin, getAnon, hasSupabase } from './_lib/supabase.js';

const MAX_FAILS = 5;
const LOCK_MIN = 15;

function need() {
  if (!hasSupabase()) throw new HttpError(503, 'database not configured', { code: 'not_configured' });
}

function readPhone(ctx: Ctx) {
  const phone = normalizePhone(str(ctx.body.phone, 30));
  if (!phone) throw new HttpError(400, 'invalid phone', { code: 'bad_phone' });
  return phone;
}

async function session(hash: string, pin: string) {
  const { data, error } = await getAnon().auth.signInWithPassword({ email: learnerEmail(hash), password: learnerPassword(hash, pin) });
  if (error || !data.session) return null;
  return { access_token: data.session.access_token, refresh_token: data.session.refresh_token, user_id: data.user.id };
}

/** Facilitator registers a learner who has no phone of her own (shared device). She cannot log in
 *  herself; her facilitator manages the plan. */
async function registerNoPhone(ctx: Ctx) {
  const staff = requireStaff(ctx);
  const admin = getAdmin();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: `n${randomUUID().replace(/-/g, '')}@learners.taleembridge.app`,
    password: `${randomUUID()}Aa1!`,
    email_confirm: true,
    user_metadata: { kind: 'learner', no_phone: true },
  });
  if (error || !created.user) throw error ?? new Error('create user failed');
  await admin.from('profiles').upsert({
    id: created.user.id,
    role: 'learner',
    display_name: str(ctx.body.display_name, 40) || null,
    province: str(ctx.body.province, 20) || null,
    district: str(ctx.body.district, 40) || null,
    created_by: staff.id,
    assigned_facilitator: staff.id,
  });
  return { learner_id: created.user.id, assisted: true };
}

async function register(ctx: Ctx) {
  need();
  if (ctx.body.no_phone === true) return registerNoPhone(ctx);
  const phone = readPhone(ctx);
  const pin = ctx.body.pin;
  if (!validPin(pin)) throw new HttpError(400, 'weak or invalid pin', { code: 'bad_pin_format' });
  const hash = phoneHash(phone);
  const admin = getAdmin();

  const { data: existing } = await admin.from('profiles').select('id').eq('phone_hash', hash).maybeSingle();
  if (existing) throw new HttpError(409, 'already registered', { code: 'exists' });

  const { data: created, error } = await admin.auth.admin.createUser({
    email: learnerEmail(hash),
    password: learnerPassword(hash, pin),
    email_confirm: true,
    user_metadata: { kind: 'learner' },
  });
  if (error || !created.user) {
    if (/already/i.test(error?.message ?? '')) throw new HttpError(409, 'already registered', { code: 'exists' });
    throw error ?? new Error('create user failed');
  }
  const assisted = ctx.user && (ctx.user.role === 'facilitator' || ctx.user.role === 'admin');
  const consentPhone = ctx.body.consent_contact_phone === true;
  await admin.from('profiles').upsert({
    id: created.user.id,
    role: 'learner',
    display_name: str(ctx.body.display_name, 40) || null,
    phone_hash: hash,
    phone_last4: phone.slice(-4),
    contact_phone: consentPhone ? `0${phone.slice(2)}` : null,
    province: str(ctx.body.province, 20) || null,
    district: str(ctx.body.district, 40) || null,
    created_by: assisted ? ctx.user!.id : null,
    assigned_facilitator: assisted ? ctx.user!.id : null,
  });

  if (assisted) return { learner_id: created.user.id, assisted: true };
  const s = await session(hash, pin);
  if (!s) throw new Error('session failed after register');
  return { session: s, learner_id: created.user.id };
}

async function checkLock(hash: string) {
  const { data } = await getAdmin().from('pin_attempts').select('*').eq('phone_hash', hash).maybeSingle();
  if (data?.locked_until && new Date(data.locked_until) > new Date()) {
    const mins = Math.ceil((new Date(data.locked_until).getTime() - Date.now()) / 60000);
    throw new HttpError(423, 'locked', { code: 'locked', minutes: mins });
  }
  return data?.fails ?? 0;
}

async function failed(hash: string, fails: number) {
  const n = fails + 1;
  await getAdmin().from('pin_attempts').upsert({
    phone_hash: hash,
    fails: n >= MAX_FAILS ? 0 : n,
    locked_until: n >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60000).toISOString() : null,
  });
  return Math.max(0, MAX_FAILS - n);
}

async function login(ctx: Ctx) {
  need();
  const phone = readPhone(ctx);
  const pin = str(ctx.body.pin, 4);
  const hash = phoneHash(phone);
  const fails = await checkLock(hash);
  const s = /^\d{4}$/.test(pin) ? await session(hash, pin) : null;
  if (!s) {
    const remaining = await failed(hash, fails);
    throw new HttpError(401, 'wrong phone or pin', { code: 'bad_pin', remaining });
  }
  await getAdmin().from('pin_attempts').delete().eq('phone_hash', hash);
  return { session: s };
}

/** Staff resets a learner's PIN (learner forgot it). */
async function reset(ctx: Ctx) {
  need();
  const staff = requireStaff(ctx);
  const learnerId = str(ctx.body.learner_id, 64);
  const pin = ctx.body.new_pin;
  if (!validPin(pin)) throw new HttpError(400, 'weak or invalid pin', { code: 'bad_pin_format' });
  const admin = getAdmin();
  const { data: p } = await admin.from('profiles').select('id,phone_hash,assigned_facilitator,created_by,role').eq('id', learnerId).maybeSingle();
  if (!p || p.role !== 'learner' || !p.phone_hash) throw new HttpError(404, 'learner not found');
  if (staff.role !== 'admin' && p.assigned_facilitator !== staff.id && p.created_by !== staff.id) throw new HttpError(403, 'not your learner');
  const { error } = await admin.auth.admin.updateUserById(learnerId, { password: learnerPassword(p.phone_hash, pin) });
  if (error) throw error;
  await admin.from('pin_attempts').delete().eq('phone_hash', p.phone_hash);
  await admin.from('facilitator_notes').insert({ learner_id: learnerId, facilitator_id: staff.id, note: 'PIN تبدیل کیا گیا (طالبہ کی درخواست پر)' });
  return { ok: true };
}

/** Facilitator links an existing learner to herself — the learner proves consent by entering her PIN. */
async function link(ctx: Ctx) {
  need();
  const staff = requireStaff(ctx);
  const phone = readPhone(ctx);
  const hash = phoneHash(phone);
  const fails = await checkLock(hash);
  const s = await session(hash, str(ctx.body.pin, 4));
  if (!s) {
    const remaining = await failed(hash, fails);
    throw new HttpError(401, 'wrong phone or pin', { code: 'bad_pin', remaining });
  }
  await getAdmin().from('profiles').update({ assigned_facilitator: staff.id }).eq('id', s.user_id);
  return { learner_id: s.user_id };
}

export default router({ register, login, reset, link });
