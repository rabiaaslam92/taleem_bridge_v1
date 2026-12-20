/* Learner session state. Persisted on the device (works for guests and offline).
 * For registered learners every change is also queued to Supabase (see lib/sync.ts). */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { newId } from '../lib/rules/plan';
import type { IntakeAnswers, Plan, ReferralStatus, RuleOutput } from '../lib/rules/types';

export type SessionMode = 'guest' | 'learner' | 'assisted';

export interface Consent { data_use: boolean; ai_processing: boolean; referral: boolean; followup: boolean; at: string }
export interface PathwayState {
  id: string;
  output: RuleOutput;
  explanation?: { text: string; why: string; model?: string } | null;
  created_at: string;
}
export interface LocalReferral {
  id: string;
  code: string;
  centre_id: string;
  centre_name: string;
  centre_phone?: string | null;
  status: ReferralStatus;
  consent_followup: boolean;
  message?: string;
  created_at: string;
  updated_at: string;
}

interface AppState {
  fontStep: number;
  sessionId: string;
  mode: SessionMode;
  learnerId: string | null;
  learnerName: string | null;
  consent: Consent | null;
  adult: boolean | null;
  intakeId: string | null;
  intakeSource: 'tap' | 'voice' | 'voice_free' | 'facilitator';
  answers: IntakeAnswers;
  storySummary: string | null;
  pathway: PathwayState | null;
  plan: Plan | null;
  referrals: LocalReferral[];
  helpOpen: boolean;

  set: (p: Partial<AppState>) => void;
  setAnswers: (p: Partial<IntakeAnswers>) => void;
  /** clear learner data (keeps font size + analytics id) */
  resetLearner: (mode?: SessionMode, learnerId?: string | null, learnerName?: string | null) => void;
}

const blank = {
  consent: null,
  adult: null,
  intakeId: null,
  intakeSource: 'tap' as const,
  answers: {},
  storySummary: null,
  pathway: null,
  plan: null,
  referrals: [],
};

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      fontStep: 1,
      sessionId: newId(),
      mode: 'guest',
      learnerId: null,
      learnerName: null,
      ...blank,
      helpOpen: false,
      set: (p) => set(p),
      setAnswers: (p) => set((s) => {
        const moved = p.district && p.district !== s.answers.district && !('area_text' in p); // a new district: the old town no longer fits
        return { answers: { ...s.answers, ...(moved ? { area_text: undefined } : {}), ...p } };
      }),
      resetLearner: (mode = 'guest', learnerId = null, learnerName = null) =>
        set({ ...blank, mode, learnerId, learnerName }),
    }),
    {
      name: 'tb-app',
      version: 1,
      partialize: ({ helpOpen: _h, set: _s, setAnswers: _a, resetLearner: _r, ...rest }) => rest,
    },
  ),
);

export const FONT_SIZES = [16, 18, 21, 24];
