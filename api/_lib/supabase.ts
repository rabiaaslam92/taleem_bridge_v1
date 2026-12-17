import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = () => process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const anonKey = () => process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

export const hasSupabase = () => !!(url() && serviceKey() && anonKey());

let _admin: SupabaseClient | null = null;
/** Service-role client: bypasses RLS. Server only. */
export function getAdmin(): SupabaseClient {
  if (!_admin) {
    _admin = createClient(url(), serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return _admin;
}

/** Fresh anon client (used to create a learner session after PIN check). */
export function getAnon(): SupabaseClient {
  return createClient(url(), anonKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}
