-- Structured work history per bench profile (used by resume generator)

create table public.candidate_profile_experiences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  sort_order int not null default 0,
  job_title text not null,
  company text not null,
  location text,
  work_mode text check (work_mode in ('remote', 'onsite', 'hybrid')),
  start_date text not null,
  end_date text,
  is_current boolean not null default false,
  bullet_count int not null default 4 check (bullet_count >= 1 and bullet_count <= 8),
  bullet_hints text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index candidate_profile_experiences_profile_idx
  on public.candidate_profile_experiences (candidate_profile_id, sort_order);

alter table public.candidate_profile_experiences enable row level security;

create policy "candidate_profile_experiences_select_org"
  on public.candidate_profile_experiences
  for select
  to authenticated
  using (organization_id = public.current_user_org_id());

create policy "candidate_profile_experiences_write_manager"
  on public.candidate_profile_experiences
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
