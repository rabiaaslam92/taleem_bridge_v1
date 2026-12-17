import { accessToken } from './supabase';
import { useApp } from '../store/app';

export class ApiError extends Error {
  constructor(public status: number, public body: Record<string, any>) {
    super(body?.error ?? `HTTP ${status}`);
  }
  get code(): string | undefined {
    return this.body?.code;
  }
}

/** Call one of our Vercel functions: api('ai', 'ask', {...}) -> POST /api/ai?task=ask */
export async function api<T = any>(fn: string, task: string, body?: unknown, timeoutMs = 30000): Promise<T> {
  const token = await accessToken();
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(`/api/${fn}?task=${encodeURIComponent(task)}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': useApp.getState().sessionId,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ac.signal,
    });
    const text = await r.text();
    let json: any = {};
    try { json = text ? JSON.parse(text) : {}; } catch { json = { error: text.slice(0, 200) }; }
    if (!r.ok) throw new ApiError(r.status, json);
    return json as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, { error: (e as Error).name === 'AbortError' ? 'timeout' : 'network', code: 'network' });
  } finally {
    clearTimeout(t);
  }
}

export interface Health { ai: boolean; stt: boolean; tts: boolean; db: boolean; pin: boolean; prompt_version?: string }
let healthP: Promise<Health> | null = null;
export function getHealth(): Promise<Health> {
  healthP ??= api<Health>('health', 'status').catch(() => ({ ai: false, stt: false, tts: false, db: false, pin: false }));
  return healthP;
}
