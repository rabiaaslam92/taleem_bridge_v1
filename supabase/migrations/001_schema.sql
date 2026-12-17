-- TaleemBridge Adult Pathways — schema (PRD v1.1 §9.1)
-- Run in Supabase SQL editor (or `supabase db push`). Safe to run once on a fresh project.

create extension if not exists pgcrypto;

-- ---------- roles & profiles ----------
do $$ begin
  create type public.user_role as enum ('learner', 'facilitator', 'admin');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'learner',
  display_name text,
  phone_hash text unique,            -- HMAC of phone (learners). Never the raw number.
  phone_last4 text,
  contact_phone text,                -- stored ONLY if learner consented to follow-up by phone
  province text,
  district text,
  assigned_facilitator uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- auto-create a profile row for every new auth user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- role helpers (security definer => no RLS recursion)
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('facilitator', 'admin'), false)
$$;

-- can the current user see/act for this learner?
create or replace function public.can_access_learner(lid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = lid
      or public.is_admin()
      or (public.my_role() = 'facilitator' and exists (
            select 1 from public.profiles p
            where p.id = lid and (p.assigned_facilitator = auth.uid() or p.created_by = auth.uid())))
$$;

-- ---------- consent ----------
create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  data_use boolean not null default false,
  ai_processing boolean not null default false,
  referral boolean not null default false,
  followup boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- intake / pathway / plan ----------
create table if not exists public.intakes (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  source text not null default 'tap' check (source in ('tap', 'voice', 'voice_free', 'facilitator')),
  completed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.pathway_outputs (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  intake_id uuid references public.intakes (id) on delete cascade,
  rule_version text not null,
  output jsonb not null,
  ai_explanation text,
  confidence text not null default 'high',
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  pathway_id uuid references public.pathway_outputs (id) on delete set null,
  content jsonb not null,             -- quarters, weekly step, tips, honest note
  progress jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'reviewed', 'overridden')),
  needs_review boolean not null default false,
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- learners may update progress but not review status
create or replace function public.guard_plan_review() returns trigger
language plpgsql as $$
begin
  if not public.is_staff() then
    if new.status is distinct from old.status
       or new.reviewed_by is distinct from old.reviewed_by
       or new.review_note is distinct from old.review_note then
      raise exception 'only staff can review plans';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists plans_guard on public.plans;
create trigger plans_guard before update on public.plans for each row execute function public.guard_plan_review();

-- ---------- directory ----------
create table if not exists public.centres (
  id text primary key default ('c-' || replace(gen_random_uuid()::text, '-', '')),
  name_ur text not null,
  name_en text,
  type text not null check (type in ('literacy', 'nfe', 'open_school', 'school', 'vocational', 'nchd_office')),
  province text not null,
  district text not null,
  area_ur text,
  address text,
  contact_phone text,
  contact_whatsapp text,
  contact_person text,
  eligibility_ur text,
  cost_ur text,
  is_free boolean,
  timing_ur text,
  women_only boolean default false,
  women_friendly_ur text,
  seats_status text default 'unknown' check (seats_status in ('available', 'limited', 'full', 'unknown')),
  source text not null default 'manual' check (source in ('nchd_website', 'manual', 'partner', 'facilitator')),
  source_url text,
  source_checked date,
  last_verified date,
  verified_by uuid references public.profiles (id) on delete set null,
  status text not null default 'pending' check (status in ('active', 'hidden', 'pending')),
  admin_notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists centres_district_idx on public.centres (district, status);

-- ---------- referrals ----------
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  centre_id text references public.centres (id) on delete set null,
  centre_name text,                   -- snapshot (centre may change later)
  status text not null default 'requested'
    check (status in ('requested', 'contacted', 'visited', 'applied', 'enrolled', 'not_yet')),
  via text not null default 'self' check (via in ('self', 'facilitator')),
  consent_followup boolean not null default false,
  next_followup_at date,
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.referral_events (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null references public.referrals (id) on delete cascade,
  status text not null,
  note text,
  actor uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- facilitator ----------
create table if not exists public.facilitator_notes (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  facilitator_id uuid references public.profiles (id) on delete set null,
  note text not null,
  override_flag boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.help_requests (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid references public.profiles (id) on delete cascade,
  display_name text,
  contact_phone text,                 -- only if the person typed it for this request
  district text,
  reason text,
  status text not null default 'open' check (status in ('open', 'claimed', 'closed')),
  claimed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- AI governance ----------
create table if not exists public.ai_audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  session_id text,
  feature text not null,              -- explain | ask | intake | intake_free | plan | message | search | dq | stt | tts | human_override
  model text,
  prompt_version text,
  input jsonb,
  output jsonb,
  grounding_sources jsonb,
  grounded boolean,
  refused boolean default false,
  fallback_used boolean default false,
  latency_ms integer,
  human_override jsonb,
  flagged_hallucination boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ai_audit_created_idx on public.ai_audit_log (created_at desc);

create table if not exists public.unanswered_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  question text not null,
  district text,
  status text not null default 'open' check (status in ('open', 'answered', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.faq (
  id text primary key default ('faq-' || replace(gen_random_uuid()::text, '-', '')),
  q_ur text not null,
  a_ur text not null,
  tags text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- metrics (anonymous funnel events, no personal data) ----------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  session_id text,
  user_id uuid,
  event text not null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_event_idx on public.events (event, created_at);

-- ---------- PIN lockout (server only) ----------
create table if not exists public.pin_attempts (
  phone_hash text primary key,
  fails integer not null default 0,
  locked_until timestamptz
);
