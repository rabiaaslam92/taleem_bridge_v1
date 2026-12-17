-- Row Level Security: learners see only their own rows; facilitators see learners assigned to / created
-- by them; admins see everything. The service-role key (Vercel functions only) bypasses RLS.

alter table public.profiles enable row level security;
alter table public.consents enable row level security;
alter table public.intakes enable row level security;
alter table public.pathway_outputs enable row level security;
alter table public.plans enable row level security;
alter table public.centres enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_events enable row level security;
alter table public.facilitator_notes enable row level security;
alter table public.help_requests enable row level security;
alter table public.ai_audit_log enable row level security;
alter table public.unanswered_questions enable row level security;
alter table public.faq enable row level security;
alter table public.events enable row level security;
alter table public.pin_attempts enable row level security;   -- no policies => server only

-- ---------- profiles ----------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (public.can_access_learner(id) or (public.is_staff() and role <> 'learner'));

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (public.can_access_learner(id)) with check (public.can_access_learner(id));

-- column-level protection: normal users can only change these columns
revoke update on public.profiles from authenticated;
grant update (display_name, contact_phone, province, district, updated_at) on public.profiles to authenticated;
-- role / assignment changes go through the admin API (service role)

-- ---------- learner-owned tables (same pattern) ----------
do $$
declare t text;
begin
  foreach t in array array['consents', 'intakes', 'pathway_outputs', 'plans', 'referrals', 'facilitator_notes'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select using (public.can_access_learner(learner_id))', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('create policy %1$s_insert on public.%1$s for insert with check (public.can_access_learner(learner_id))', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('create policy %1$s_update on public.%1$s for update using (public.can_access_learner(learner_id)) with check (public.can_access_learner(learner_id))', t);
  end loop;
end $$;

-- facilitator notes: written only by staff
drop policy if exists facilitator_notes_insert on public.facilitator_notes;
create policy facilitator_notes_insert on public.facilitator_notes for insert
  with check (public.is_staff() and public.can_access_learner(learner_id));

-- ---------- referral events ----------
drop policy if exists referral_events_select on public.referral_events;
create policy referral_events_select on public.referral_events for select
  using (exists (select 1 from public.referrals r where r.id = referral_id and public.can_access_learner(r.learner_id)));
drop policy if exists referral_events_insert on public.referral_events;
create policy referral_events_insert on public.referral_events for insert
  with check (exists (select 1 from public.referrals r where r.id = referral_id and public.can_access_learner(r.learner_id)));

-- ---------- centres ----------
drop policy if exists centres_public_read on public.centres;
create policy centres_public_read on public.centres for select
  using (status = 'active' or public.is_staff());
drop policy if exists centres_admin_write on public.centres;
create policy centres_admin_write on public.centres for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists centres_facilitator_suggest on public.centres;
create policy centres_facilitator_suggest on public.centres for insert
  with check (public.is_staff() and status = 'pending' and source = 'facilitator');

-- ---------- help requests (anyone may ask for help) ----------
drop policy if exists help_insert on public.help_requests;
create policy help_insert on public.help_requests for insert
  with check (learner_id is null or learner_id = auth.uid() or public.is_staff());
drop policy if exists help_staff on public.help_requests;
create policy help_staff on public.help_requests for select using (public.is_staff() or learner_id = auth.uid());
drop policy if exists help_staff_update on public.help_requests;
create policy help_staff_update on public.help_requests for update using (public.is_staff()) with check (public.is_staff());

-- ---------- AI audit / unanswered (written by server; read by admin) ----------
drop policy if exists audit_admin_read on public.ai_audit_log;
create policy audit_admin_read on public.ai_audit_log for select using (public.is_admin());
drop policy if exists audit_admin_update on public.ai_audit_log;
create policy audit_admin_update on public.ai_audit_log for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists audit_staff_override on public.ai_audit_log;
create policy audit_staff_override on public.ai_audit_log for insert
  with check (public.is_staff() and feature = 'human_override');

drop policy if exists unanswered_admin on public.unanswered_questions;
create policy unanswered_admin on public.unanswered_questions for all using (public.is_admin()) with check (public.is_admin());

-- ---------- FAQ ----------
drop policy if exists faq_read on public.faq;
create policy faq_read on public.faq for select using (active or public.is_admin());
drop policy if exists faq_admin on public.faq;
create policy faq_admin on public.faq for all using (public.is_admin()) with check (public.is_admin());

-- ---------- events: anyone can log an anonymous funnel event; only admin reads ----------
drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert
  with check (user_id is null or user_id = auth.uid());
drop policy if exists events_admin on public.events;
create policy events_admin on public.events for select using (public.is_admin());

-- anon role needs basic grants (Supabase grants these by default on public schema; kept explicit)
grant usage on schema public to anon, authenticated;
grant select on public.centres, public.faq to anon;
grant insert on public.events, public.help_requests to anon;
