import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export type Role = 'learner' | 'facilitator' | 'admin';

interface AuthState {
  ready: boolean;
  userId: string | null;
  role: Role | null;
  displayName: string | null;
  email: string | null;
  init: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

let started = false;

export const useAuth = create<AuthState>((set, get) => ({
  ready: !supabase,
  userId: null,
  role: null,
  displayName: null,
  email: null,

  init: async () => {
    if (!supabase || started) return;
    started = true;
    const { data } = await supabase.auth.getSession();
    set({ userId: data.session?.user.id ?? null, email: data.session?.user.email ?? null });
    await get().refreshProfile();
    set({ ready: true });
    supabase.auth.onAuthStateChange((_e, s) => {
      const id = s?.user.id ?? null;
      if (id !== get().userId) {
        set({ userId: id, email: s?.user.email ?? null, role: null, displayName: null });
        void get().refreshProfile();
      }
    });
  },

  refreshProfile: async () => {
    const id = get().userId;
    if (!supabase || !id) return set({ role: null, displayName: null });
    const { data } = await supabase.from('profiles').select('role,display_name,is_active').eq('id', id).maybeSingle();
    if (data && data.is_active === false) {
      await supabase.auth.signOut();
      return set({ userId: null, role: null, displayName: null });
    }
    set({ role: (data?.role as Role) ?? 'learner', displayName: data?.display_name ?? null });
  },

  signOut: async () => {
    if (supabase) await supabase.auth.signOut();
    set({ userId: null, role: null, displayName: null, email: null });
  },
}));

export const isStaffRole = (r: Role | null) => r === 'facilitator' || r === 'admin';
