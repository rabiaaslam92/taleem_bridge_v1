/* Shared domain types (used by the browser app AND the Vercel API functions).
 * Keep relative imports in src/lib/rules and src/data with a `.js` suffix. */

export type Grade = 'none' | 'some_primary' | 'primary' | 'middle' | 'matric' | 'inter';
export type Evidence = 'yes' | 'no' | 'unsure';
export type Reading = 'low' | 'some' | 'good';
export type Travel = 'home' | 'walk' | 'rickshaw' | 'bus';
export type StudyTime = 'lt3' | '3to6' | '6to10' | 'gt10';
export type Goal = 'literacy' | 'help_children' | 'matric' | 'skill' | 'job' | 'further';
export type Barrier = 'cost' | 'childcare' | 'transport' | 'safety' | 'permission' | 'time' | 'none';
export type ContactMethod = 'call' | 'whatsapp' | 'sms' | 'facilitator' | 'none';
export type SafeTime = 'morning' | 'afternoon' | 'evening';

export interface IntakeAnswers {
  last_grade?: Grade;
  evidence?: Evidence;
  reading?: Reading;
  province?: string;
  district?: string;
  area_text?: string;
  travel?: Travel;
  study_time?: StudyTime;
  goal?: Goal;
  barriers?: Barrier[];
  contact_method?: ContactMethod;
  safe_time?: SafeTime;
  consent_referral?: boolean;
  consent_followup?: boolean;
  /** what the learner said in her own words (voice / free text) */
  own_words?: string;
}

export type StageKey =
  | 'literacy' | 'primary_eq' | 'middle_eq' | 'middle_cert' | 'matric' | 'matric_prep' | 'skill' | 'inter' | 'job_ready';

export type CentreType = 'literacy' | 'nfe' | 'open_school' | 'school' | 'vocational' | 'nchd_office';

export interface StageDef {
  key: StageKey;
  title_ur: string;
  short_ur: string;
  description_ur: string;
  months: [number, number];
  centre_types: CentreType[];
  milestones_ur: string[];
}

export interface PathwayStage {
  key: StageKey;
  title_ur: string;
  short_ur: string;
  description_ur: string;
  months: [number, number];
  duration_ur: string;
  optional: boolean;
}

export interface Pathway {
  key: string;
  title_ur: string;
  stages: PathwayStage[];
  total_ur: string;
}

export interface RuleOutput {
  rule_version: string;
  recommended: Pathway;
  alternative: Pathway | null;
  why_ur: string[];
  honest_notes_ur: string[];
  documents_ur: string[];
  cost_note_ur: string;
  travel_note_ur: string;
  study_note_ur: string;
  barrier_tips_ur: string[];
  next_step_ur: string;
  one_year_matric_prep_allowed: boolean;
  confidence: 'high' | 'low';
  low_confidence_reasons_ur: string[];
  centre_types_priority: CentreType[];
}

export interface PlanMilestone { id: string; text_ur: string; optional?: boolean }
export interface PlanQuarter { q: 1 | 2 | 3 | 4; title_ur: string; months_ur: string; milestones: PlanMilestone[] }

export interface Plan {
  id: string;
  pathway_id?: string;
  created_at: string;
  updated_at?: string;
  quarters: PlanQuarter[];
  weekly_step_ur: string;
  tips_ur: string[];
  honest_note_ur: string;
  status: 'draft' | 'reviewed' | 'overridden';
  review_note?: string;
  reviewed_by_name?: string;
  /** milestone id -> ISO date when done */
  progress: Record<string, string>;
}

export type ReferralStatus = 'requested' | 'contacted' | 'visited' | 'applied' | 'enrolled' | 'not_yet';

export interface Centre {
  id: string;
  name_ur: string;
  name_en?: string | null;
  type: CentreType;
  province: string;
  district: string;
  area_ur?: string | null;
  address?: string | null;
  contact_phone?: string | null;
  contact_whatsapp?: string | null;
  contact_person?: string | null;
  eligibility_ur?: string | null;
  cost_ur?: string | null;
  is_free?: boolean | null;
  timing_ur?: string | null;
  women_only?: boolean | null;
  women_friendly_ur?: string | null;
  seats_status?: 'available' | 'limited' | 'full' | 'unknown' | null;
  source: 'nchd_website' | 'manual' | 'partner' | 'facilitator';
  source_url?: string | null;
  source_checked?: string | null;
  last_verified?: string | null;
  status: 'active' | 'hidden' | 'pending';
  updated_at?: string | null;
}
