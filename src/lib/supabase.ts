import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** null => "demo mode": guest-only, bundled NCHD directory, nothing saved online. */
export const supabase: SupabaseClient | null =
  url && key && !url.includes('YOUR-PROJECT')
    ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tb-auth' } })
    : null;

export const isDemo = !supabase;

export async function accessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}
