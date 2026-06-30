-- Structured education per bench profile (used by resume generator)

create table public.candidate_profile_education (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete cascade,
  sort_order int not null default 0,
  degree text not null,
  institution text not null,
  start_date text not null,
  end_date text,
  is_current boolean not null default false,
  transcript text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index candidate_profile_education_profile_idx
  on public.candidate_profile_education (candidate_profile_id, sort_order);

alter table public.candidate_profile_education enable row level security;

create policy "candidate_profile_education_select_org"
  on public.candidate_profile_education
  for select
  to authenticated
  using (organization_id = public.current_user_org_id());

create policy "candidate_profile_education_write_manager"
  on public.candidate_profile_education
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
