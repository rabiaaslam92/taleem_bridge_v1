import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdmin, hasSupabase } from './supabase.js';

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: Record<string, unknown> = {}) {
    super(message);
  }
}

export interface Caller { id: string; role: 'learner' | 'facilitator' | 'admin'; is_active: boolean }

export interface Ctx {
  req: VercelRequest;
  res: VercelResponse;
  body: Record<string, any>;
  query: Record<string, string>;
  user: Caller | null;
  ip: string;
  sessionId: string;
}

export type Task = (ctx: Ctx) => Promise<unknown>;

/** Marker for tasks that already wrote the response themselves (e.g. binary audio). */
export const RAW = Symbol('raw');

async function getCaller(req: VercelRequest): Promise<Caller | null> {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ') || !hasSupabase()) return null;
  const token = h.slice(7);
  const admin = getAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: p } = await admin.from('profiles').select('role,is_active').eq('id', data.user.id).maybeSingle();
  return { id: data.user.id, role: (p?.role ?? 'learner') as Caller['role'], is_active: p?.is_active ?? true };
}

export function router(tasks: Record<string, Task>) {
  return async (req: VercelRequest, res: VercelResponse) => {
    try {
      if (req.method !== 'POST' && req.method !== 'GET') throw new HttpError(405, 'method not allowed');
      const query = Object.fromEntries(Object.entries(req.query ?? {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v ?? '')]));
      const fn = tasks[query.task ?? ''];
      if (!fn) throw new HttpError(404, 'unknown task');
      let body: Record<string, any> = {};
      if (req.method === 'POST') {
        body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});
      }
      const user = await getCaller(req);
      if (user && !user.is_active) throw new HttpError(403, 'account disabled');
      const ip = String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0].trim();
      const sessionId = String(req.headers['x-session-id'] ?? '').slice(0, 64);
      const out = await fn({ req, res, body, query, user, ip, sessionId });
      if (out === RAW) return;
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(out ?? { ok: true });
    } catch (e) {
      const err = e as Error;
      const status = e instanceof HttpError ? e.status : 500;
      if (status >= 500) console.error('[api]', err);
      res.status(status).json({ error: status >= 500 ? 'server_error' : err.message, ...(e instanceof HttpError ? e.extra : {}) });
    }
  };
}

export function requireUser(ctx: Ctx): Caller {
  if (!ctx.user) throw new HttpError(401, 'login required');
  return ctx.user;
}
export function requireStaff(ctx: Ctx): Caller {
  const u = requireUser(ctx);
  if (u.role !== 'facilitator' && u.role !== 'admin') throw new HttpError(403, 'staff only');
  return u;
}
export function requireAdmin(ctx: Ctx): Caller {
  const u = requireUser(ctx);
  if (u.role !== 'admin') throw new HttpError(403, 'admin only');
  return u;
}

export const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
