-- External bidders: type, per-apply rate, job attribution, billable events

create type public.bidder_type as enum ('internal', 'external');

alter table public.profiles
  add column if not exists bidder_type public.bidder_type not null default 'internal',
  add column if not exists rate_per_bid numeric(10, 4);

comment on column public.profiles.bidder_type is 'Bidder classification — internal staff vs external contractor';
comment on column public.profiles.rate_per_bid is 'Flat USD rate per applied job (external bidders only)';

alter table public.jobs
  add column if not exists added_by_id uuid references public.profiles (id) on delete set null;

create index if not exists jobs_added_by_id_idx on public.jobs (added_by_id);

comment on column public.jobs.added_by_id is 'Member who manually added this link; null for scrapes / legacy imports';

create table public.bidder_billable_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  bidder_id uuid not null references public.profiles (id) on delete restrict,
  job_id uuid not null references public.jobs (id) on delete cascade,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete restrict,
  rate_per_bid numeric(10, 4) not null,
  amount numeric(10, 4) not null,
  created_at timestamptz not null default now(),
  unique (bidder_id, job_id, candidate_profile_id)
);

create index bidder_billable_events_bidder_created_idx
  on public.bidder_billable_events (bidder_id, created_at desc);

create index bidder_billable_events_org_created_idx
  on public.bidder_billable_events (organization_id, created_at desc);
