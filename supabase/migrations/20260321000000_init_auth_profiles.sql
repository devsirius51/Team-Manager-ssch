-- Organizations & teams
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  name text not null,
  created_at timestamptz not null default now()
);

create type public.app_user_role as enum (
  'super_admin',
  'admin',
  'manager',
  'bidder',
  'caller',
  'profile_provider'
);

create type public.app_user_status as enum ('active', 'inactive');

-- App profile linked 1:1 to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete restrict,
  team_id uuid references public.teams (id) on delete set null,
  email text not null unique,
  first_name text not null,
  last_name text not null,
  role public.app_user_role not null,
  status public.app_user_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_organization_id_idx on public.profiles (organization_id);
create index if not exists profiles_team_id_idx on public.profiles (team_id);
create index if not exists profiles_role_idx on public.profiles (role);

-- Seed org + team (stable ids for demo seed script)
insert into public.organizations (id, name, slug)
values ('11111111-1111-1111-1111-111111111111', 'Acme Agency', 'acme-agency')
on conflict (id) do nothing;

insert into public.teams (id, organization_id, name)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Alpha Team'
)
on conflict (id) do nothing;

alter table public.organizations enable row level security;
alter table public.teams enable row level security;
alter table public.profiles enable row level security;

-- Authenticated users can read their own profile (login + session restore)
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Teams readable when linked from own profile (team name in UI)
create policy "teams_select_member"
  on public.teams
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.team_id = teams.id
    )
  );

create or replace function public.set_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_profiles_updated_at();
