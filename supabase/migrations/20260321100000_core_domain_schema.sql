-- Core domain schema: engineer profiles, jobs, applications, interviews,
-- assignments, notifications, audit. Builds on init_auth_profiles migration.

-- ---------------------------------------------------------------------------
-- Extensions to existing auth tables
-- ---------------------------------------------------------------------------

alter table public.organizations
  add column if not exists updated_at timestamptz not null default now();

alter table public.teams
  add column if not exists manager_id uuid references public.profiles (id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

alter type public.app_user_status add value if not exists 'suspended';

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.candidate_profile_status as enum ('active', 'paused', 'archived');

create type public.job_status as enum (
  'new',
  'available',
  'claimed',
  'applied',
  'closed',
  'expired'
);

create type public.job_source_type as enum ('linkedin', 'joblight', 'manual', 'other');

create type public.work_mode as enum ('remote', 'onsite', 'hybrid');

create type public.employment_type as enum ('full_time', 'contract', 'part_time');

create type public.application_status as enum (
  'draft',
  'submitted',
  'recruiter_replied',
  'interview_scheduled',
  'interview_done',
  'won',
  'lost',
  'withdrawn'
);

create type public.interview_status as enum (
  'scheduled',
  'completed',
  'cancelled',
  'no_show'
);

create type public.interview_outcome as enum (
  'pending',
  'passed',
  'failed',
  'next_round',
  'withdrawn'
);

create type public.scrape_run_status as enum ('running', 'success', 'failed');

create type public.audit_action as enum (
  'create',
  'update',
  'delete',
  'status_change',
  'assign',
  'reassign'
);

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_role()
returns public.app_user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.current_user_team_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select team_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin_or_above()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('admin', 'super_admin')
      from public.profiles
      where id = auth.uid()
    ),
    false
  )
$$;

create or replace function public.is_manager_or_above()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select role in ('manager', 'admin', 'super_admin')
      from public.profiles
      where id = auth.uid()
    ),
    false
  )
$$;

create or replace function public.shares_team_with(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.team_id is not null
      and p.team_id = target_team_id
  )
$$;

-- ---------------------------------------------------------------------------
-- Engineer / bench profiles (distinct from auth `profiles`)
-- ---------------------------------------------------------------------------

create table public.candidate_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  provider_id uuid not null references public.profiles (id) on delete restrict,
  display_name text not null,
  title text not null,
  summary text,
  skills text[] not null default '{}',
  status public.candidate_profile_status not null default 'active',
  portfolio_url text,
  linkedin_url text,
  resume_storage_path text,
  resume_file_name text,
  resume_mime_type text,
  resume_size_bytes bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index candidate_profiles_organization_id_idx
  on public.candidate_profiles (organization_id);

create index candidate_profiles_provider_id_idx
  on public.candidate_profiles (provider_id);

create index candidate_profiles_status_idx
  on public.candidate_profiles (status);

create trigger candidate_profiles_updated_at
  before update on public.candidate_profiles
  for each row
  execute function public.set_updated_at();

create table public.candidate_profile_projects (
  id uuid primary key default gen_random_uuid(),
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  name text not null,
  description text,
  tech_stack text[] not null default '{}',
  url text,
  start_date date,
  end_date date,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index candidate_profile_projects_profile_idx
  on public.candidate_profile_projects (candidate_profile_id, sort_order);

create trigger candidate_profile_projects_updated_at
  before update on public.candidate_profile_projects
  for each row
  execute function public.set_updated_at();

-- Manager assigns which bidders may use a candidate profile
create table public.profile_bidder_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade,
  assigned_by_id uuid not null references public.profiles (id) on delete restrict,
  assigned_at timestamptz not null default now(),
  unique (candidate_profile_id, bidder_id)
);

create index profile_bidder_assignments_bidder_idx
  on public.profile_bidder_assignments (bidder_id);

-- ---------------------------------------------------------------------------
-- Job sources & scrape runs
-- ---------------------------------------------------------------------------

create table public.job_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  type public.job_source_type not null,
  name text not null,
  enabled boolean not null default true,
  scrape_interval_minutes int not null default 360,
  config jsonb not null default '{}',
  last_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index job_sources_organization_id_idx
  on public.job_sources (organization_id);

create trigger job_sources_updated_at
  before update on public.job_sources
  for each row
  execute function public.set_updated_at();

create table public.scrape_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  source_id uuid not null references public.job_sources (id) on delete cascade,
  status public.scrape_run_status not null default 'running',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  jobs_found int not null default 0,
  jobs_created int not null default 0,
  jobs_duplicated int not null default 0,
  error_message text,
  created_at timestamptz not null default now()
);

create index scrape_runs_source_started_idx
  on public.scrape_runs (source_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Jobs
-- ---------------------------------------------------------------------------

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  source_id uuid references public.job_sources (id) on delete set null,
  source_type public.job_source_type not null default 'manual',
  external_id text,
  url text not null,
  url_hash text not null,
  title text not null,
  company text not null,
  location text,
  description text,
  tags text[] not null default '{}',
  tech_stack text[] not null default '{}',
  work_mode public.work_mode,
  employment_type public.employment_type,
  experience_level text,
  salary_range text,
  status public.job_status not null default 'new',
  skip_reason text,
  posted_at timestamptz,
  scraped_at timestamptz,
  expires_at timestamptz,
  claimed_by_id uuid references public.profiles (id) on delete set null,
  claimed_at timestamptz,
  assigned_to_id uuid references public.profiles (id) on delete set null,
  scrape_run_id uuid references public.scrape_runs (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, url_hash)
);

create index jobs_organization_status_idx
  on public.jobs (organization_id, status);

create index jobs_claimed_by_idx
  on public.jobs (claimed_by_id);

create index jobs_posted_at_idx
  on public.jobs (posted_at desc nulls last);

create trigger jobs_updated_at
  before update on public.jobs
  for each row
  execute function public.set_updated_at();

-- Per-profile eligibility / applied tags on a job (JobLink profileTags)
create table public.job_profile_tags (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  applied boolean not null default false,
  skip_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_profile_id)
);

create index job_profile_tags_profile_idx
  on public.job_profile_tags (candidate_profile_id);

create trigger job_profile_tags_updated_at
  before update on public.job_profile_tags
  for each row
  execute function public.set_updated_at();

-- Manager assigns a job to a bidder before apply
create table public.job_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  job_id uuid not null references public.jobs (id) on delete cascade,
  bidder_id uuid not null references public.profiles (id) on delete cascade,
  assigned_by_id uuid not null references public.profiles (id) on delete restrict,
  assigned_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (job_id, bidder_id)
);

create index job_assignments_bidder_idx
  on public.job_assignments (bidder_id);

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  job_id uuid not null references public.jobs (id) on delete restrict,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete restrict,
  bidder_id uuid not null references public.profiles (id) on delete restrict,
  status public.application_status not null default 'draft',
  resume_file_name text,
  resume_label text,
  submitted_at timestamptz,
  offered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, job_id, candidate_profile_id)
);

create index applications_profile_status_idx
  on public.applications (candidate_profile_id, status);

create index applications_bidder_created_idx
  on public.applications (bidder_id, created_at desc);

create index applications_job_idx
  on public.applications (job_id);

create index applications_organization_status_idx
  on public.applications (organization_id, status);

create trigger applications_updated_at
  before update on public.applications
  for each row
  execute function public.set_updated_at();

create table public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  changed_by_id uuid not null references public.profiles (id) on delete restrict,
  note text,
  created_at timestamptz not null default now()
);

create index application_status_history_app_idx
  on public.application_status_history (application_id, created_at desc);

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete restrict,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index application_notes_app_idx
  on public.application_notes (application_id, created_at desc);

create trigger application_notes_updated_at
  before update on public.application_notes
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Interviews
-- ---------------------------------------------------------------------------

create table public.interviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  application_id uuid not null references public.applications (id) on delete restrict,
  caller_id uuid references public.profiles (id) on delete set null,
  status public.interview_status not null default 'scheduled',
  outcome public.interview_outcome not null default 'pending',
  outcome_reason text,
  outcome_reason_note text,
  scheduled_at timestamptz not null,
  timezone text not null default 'UTC',
  duration_minutes int,
  recruiter_name text,
  recruiter_email text,
  meeting_link text,
  recording_url text,
  prep_notes text,
  outcome_notes text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index interviews_caller_scheduled_idx
  on public.interviews (caller_id, scheduled_at);

create index interviews_application_idx
  on public.interviews (application_id);

create index interviews_organization_status_idx
  on public.interviews (organization_id, status);

create trigger interviews_updated_at
  before update on public.interviews
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Notifications & audit
-- ---------------------------------------------------------------------------

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_read_idx
  on public.notifications (user_id, read_at);

create index notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  actor_id uuid not null references public.profiles (id) on delete restrict,
  action public.audit_action not null,
  entity_type text not null,
  entity_id uuid not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index audit_events_org_created_idx
  on public.audit_events (organization_id, created_at desc);

create index audit_events_entity_idx
  on public.audit_events (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.candidate_profiles enable row level security;
alter table public.candidate_profile_projects enable row level security;
alter table public.profile_bidder_assignments enable row level security;
alter table public.job_sources enable row level security;
alter table public.scrape_runs enable row level security;
alter table public.jobs enable row level security;
alter table public.job_profile_tags enable row level security;
alter table public.job_assignments enable row level security;
alter table public.applications enable row level security;
alter table public.application_status_history enable row level security;
alter table public.application_notes enable row level security;
alter table public.interviews enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;

-- Organizations: members read own org
create policy "organizations_select_member"
  on public.organizations
  for select
  to authenticated
  using (id = public.current_user_org_id());

-- Teams: org members read all teams in org; managers also had team-scoped policy from init
create policy "teams_select_org"
  on public.teams
  for select
  to authenticated
  using (organization_id = public.current_user_org_id());

-- Auth profiles: org members list (Members page); own row already allowed by init policy
create policy "profiles_select_org"
  on public.profiles
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or team_id = public.current_user_team_id()
      or id = auth.uid()
    )
  );

-- Candidate profiles
create policy "candidate_profiles_select_org"
  on public.candidate_profiles
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or provider_id = auth.uid()
      or exists (
        select 1
        from public.profile_bidder_assignments pba
        where pba.candidate_profile_id = candidate_profiles.id
          and pba.bidder_id = auth.uid()
      )
      or exists (
        select 1
        from public.applications a
        where a.candidate_profile_id = candidate_profiles.id
          and a.bidder_id = auth.uid()
      )
    )
  );

create policy "candidate_profiles_insert_provider"
  on public.candidate_profiles
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and (
      (provider_id = auth.uid() and public.current_user_role() = 'profile_provider')
      or public.is_manager_or_above()
    )
  );

create policy "candidate_profiles_update_owner_or_manager"
  on public.candidate_profiles
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (provider_id = auth.uid() or public.is_manager_or_above())
  )
  with check (
    organization_id = public.current_user_org_id()
    and (provider_id = auth.uid() or public.is_manager_or_above())
  );

-- Projects inherit candidate profile access
create policy "candidate_profile_projects_select"
  on public.candidate_profile_projects
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.candidate_profiles cp
      where cp.id = candidate_profile_projects.candidate_profile_id
        and cp.organization_id = public.current_user_org_id()
    )
  );

create policy "candidate_profile_projects_write"
  on public.candidate_profile_projects
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.candidate_profiles cp
      where cp.id = candidate_profile_projects.candidate_profile_id
        and cp.organization_id = public.current_user_org_id()
        and (cp.provider_id = auth.uid() or public.is_manager_or_above())
    )
  )
  with check (
    exists (
      select 1
      from public.candidate_profiles cp
      where cp.id = candidate_profile_projects.candidate_profile_id
        and cp.organization_id = public.current_user_org_id()
        and (cp.provider_id = auth.uid() or public.is_manager_or_above())
    )
  );

-- Profile ↔ bidder assignments (managers write; bidders read own)
create policy "profile_bidder_assignments_select"
  on public.profile_bidder_assignments
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (public.is_manager_or_above() or bidder_id = auth.uid())
  );

create policy "profile_bidder_assignments_write_manager"
  on public.profile_bidder_assignments
  for all
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  )
  with check (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

-- Jobs: org members read; bidders/managers write per role
create policy "jobs_select_org"
  on public.jobs
  for select
  to authenticated
  using (organization_id = public.current_user_org_id());

create policy "jobs_insert_manager"
  on public.jobs
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

create policy "jobs_update_manager_or_claim"
  on public.jobs
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or claimed_by_id = auth.uid()
      or assigned_to_id = auth.uid()
      or public.current_user_role() = 'bidder'
    )
  )
  with check (organization_id = public.current_user_org_id());

create policy "job_profile_tags_select_org"
  on public.job_profile_tags
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.jobs j
      where j.id = job_profile_tags.job_id
        and j.organization_id = public.current_user_org_id()
    )
  );

create policy "job_profile_tags_write_org_member"
  on public.job_profile_tags
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.jobs j
      where j.id = job_profile_tags.job_id
        and j.organization_id = public.current_user_org_id()
    )
  )
  with check (
    exists (
      select 1
      from public.jobs j
      where j.id = job_profile_tags.job_id
        and j.organization_id = public.current_user_org_id()
    )
  );

create policy "job_assignments_select"
  on public.job_assignments
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (public.is_manager_or_above() or bidder_id = auth.uid())
  );

create policy "job_assignments_write_manager"
  on public.job_assignments
  for all
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  )
  with check (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

-- Applications
create policy "applications_select_scoped"
  on public.applications
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or bidder_id = auth.uid()
      or exists (
        select 1
        from public.candidate_profiles cp
        where cp.id = applications.candidate_profile_id
          and cp.provider_id = auth.uid()
      )
      or exists (
        select 1
        from public.interviews i
        where i.application_id = applications.id
          and i.caller_id = auth.uid()
      )
    )
  );

create policy "applications_insert_bidder"
  on public.applications
  for insert
  to authenticated
  with check (
    organization_id = public.current_user_org_id()
    and (
      bidder_id = auth.uid()
      or public.is_manager_or_above()
    )
  );

create policy "applications_update_scoped"
  on public.applications
  for update
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or bidder_id = auth.uid()
      or exists (
        select 1
        from public.interviews i
        where i.application_id = applications.id
          and i.caller_id = auth.uid()
      )
    )
  )
  with check (organization_id = public.current_user_org_id());

-- Application history & notes follow application visibility
create policy "application_status_history_select"
  on public.application_status_history
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.applications a
      where a.id = application_status_history.application_id
        and a.organization_id = public.current_user_org_id()
    )
  );

create policy "application_status_history_insert"
  on public.application_status_history
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.applications a
      where a.id = application_status_history.application_id
        and a.organization_id = public.current_user_org_id()
    )
  );

create policy "application_notes_select"
  on public.application_notes
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.applications a
      where a.id = application_notes.application_id
        and a.organization_id = public.current_user_org_id()
    )
  );

create policy "application_notes_write"
  on public.application_notes
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.applications a
      where a.id = application_notes.application_id
        and a.organization_id = public.current_user_org_id()
    )
  )
  with check (
    exists (
      select 1
      from public.applications a
      where a.id = application_notes.application_id
        and a.organization_id = public.current_user_org_id()
    )
  );

-- Interviews
create policy "interviews_select_scoped"
  on public.interviews
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or caller_id = auth.uid()
      or exists (
        select 1
        from public.applications a
        where a.id = interviews.application_id
          and a.bidder_id = auth.uid()
      )
      or exists (
        select 1
        from public.applications a
        join public.candidate_profiles cp on cp.id = a.candidate_profile_id
        where a.id = interviews.application_id
          and cp.provider_id = auth.uid()
      )
    )
  );

create policy "interviews_write_manager_or_caller"
  on public.interviews
  for all
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or caller_id = auth.uid()
    )
  )
  with check (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or caller_id = auth.uid()
    )
  );

-- Notifications: own rows only (Realtime-safe)
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Job sources & scrape runs: admin/manager read; admin write
create policy "job_sources_select_manager"
  on public.job_sources
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

create policy "job_sources_write_admin"
  on public.job_sources
  for all
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_admin_or_above()
  )
  with check (
    organization_id = public.current_user_org_id()
    and public.is_admin_or_above()
  );

create policy "scrape_runs_select_manager"
  on public.scrape_runs
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_manager_or_above()
  );

-- Audit: admins only
create policy "audit_events_select_admin"
  on public.audit_events
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and public.is_admin_or_above()
  );

-- ---------------------------------------------------------------------------
-- Realtime (notifications)
-- ---------------------------------------------------------------------------

alter table public.notifications replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end $$;

-- ---------------------------------------------------------------------------
-- Storage: resumes bucket (private)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  10485760,
  array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

create policy "resumes_select_org_member"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );

create policy "resumes_insert_org_member"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );

create policy "resumes_update_org_member"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  )
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );

create policy "resumes_delete_manager"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
    and public.is_manager_or_above()
  );
