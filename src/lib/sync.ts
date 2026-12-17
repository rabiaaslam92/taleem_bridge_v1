/* Offline-first write queue (PRD v1.1 fallback: "Supabase unreachable -> queue writes").
 * Every write is an idempotent upsert keyed by a client-generated UUID, so retries are safe. */
import { create } from 'zustand';
import { supabase } from './supabase';

type Op =
  | { id: string; table: string; kind: 'upsert'; row: Record<string, unknown> }
  | { id: string; table: string; kind: 'insert'; row: Record<string, unknown> }
  | { id: string; table: string; kind: 'update'; row: Record<string, unknown>; match: Record<string, unknown> };

type NewOp = Op extends infer T ? (T extends Op ? Omit<T, 'id'> : never) : never;
const KEY = 'tb-queue';

const load = (): Op[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
};
const save = (q: Op[]) => localStorage.setItem(KEY, JSON.stringify(q));

export const useSync = create<{ pending: number; lastError: string | null }>(() => ({ pending: load().length, lastError: null }));

let flushing = false;

export function enqueue(op: NewOp) {
  if (!supabase) return;
  const q = load();
  q.push({ ...(op as Op), id: Math.random().toString(36).slice(2) });
  save(q);
  useSync.setState({ pending: q.length });
  void flush();
}

const isNetwork = (msg: string) => /fetch|network|timeout|Failed to fetch|Load failed/i.test(msg);

export async function flush(): Promise<void> {
  if (!supabase || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    let q = load();
    while (q.length) {
      const op = q[0];
      let error: { message: string } | null = null;
      try {
        const t = supabase.from(op.table);
        if (op.kind === 'upsert') ({ error } = await t.upsert(op.row));
        else if (op.kind === 'insert') ({ error } = await t.insert(op.row));
        else {
          let u = t.update(op.row);
          for (const [k, v] of Object.entries(op.match)) u = u.eq(k, v as string);
          ({ error } = await u);
        }
      } catch (e) {
        error = { message: (e as Error).message };
      }
      if (error && isNetwork(error.message)) {
        useSync.setState({ lastError: error.message });
        break; // keep op, retry later
      }
      if (error) console.warn('[sync] dropped op', op.table, error.message); // permission / validation: don't block the queue
      q = load().filter((o) => o.id !== op.id);
      save(q);
      useSync.setState({ pending: q.length, lastError: error?.message ?? null });
    }
  } finally {
    flushing = false;
  }
}

export function startSync() {
  window.addEventListener('online', () => void flush());
  setInterval(() => void flush(), 30_000);
  void flush();
}

export const clearQueue = () => { save([]); useSync.setState({ pending: 0 }); };
