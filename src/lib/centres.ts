/* Directory loading: Supabase -> on-device cache (offline) -> bundled NCHD offices (always available). */
import { useEffect, useState } from 'react';
import { NCHD_CENTRES } from '../data/seedCentres';
import type { Centre } from './rules/types';
import { supabase } from './supabase';

const KEY = 'tb-centres';
const MAX_AGE = 6 * 60 * 60 * 1000;

interface Cache { at: number; items: Centre[] }

const readCache = (): Cache | null => {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
};

let inflight: Promise<{ items: Centre[]; source: 'live' | 'cache' | 'seed' }> | null = null;

export function loadCentres(force = false) {
  if (inflight && !force) return inflight;
  inflight = (async () => {
    const cache = readCache();
    if (!force && cache && Date.now() - cache.at < MAX_AGE) return { items: cache.items, source: 'cache' as const };
    if (supabase && navigator.onLine) {
      const { data, error } = await supabase.from('centres').select('*').eq('status', 'active').limit(2000);
      if (!error && data?.length) {
        try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), items: data })); } catch { /* quota */ }
        return { items: data as Centre[], source: 'live' as const };
      }
    }
    if (cache) return { items: cache.items, source: 'cache' as const };
    return { items: NCHD_CENTRES, source: 'seed' as const };
  })();
  return inflight;
}

export function useCentres() {
  const [state, set] = useState<{ items: Centre[]; source: string; loading: boolean }>({ items: [], source: '', loading: true });
  useEffect(() => {
    let live = true;
    loadCentres().then((r) => live && set({ ...r, loading: false }));
    return () => { live = false; };
  }, []);
  return state;
}

export const clearCentreCache = () => { localStorage.removeItem(KEY); inflight = null; };
