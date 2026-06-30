-- Speed up profile/team reads used on every session and auth check.

-- Single-row lookup for RLS helpers (one profiles read per statement, not one per helper).
create or replace function public.current_user_claims()
returns table (
  organization_id uuid,
  role public.app_user_role,
  team_id uuid
)
language sql
stable
security definer
set search_path = public
as $$
  select organization_id, role, team_id
  from public.profiles
  where id = auth.uid()
$$;

create or replace function public.current_user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.current_user_claims()
$$;

create or replace function public.current_user_role()
returns public.app_user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.current_user_claims()
$$;

create or replace function public.current_user_team_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select team_id from public.current_user_claims()
$$;

create or replace function public.is_admin_or_above()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role in ('admin', 'super_admin') from public.current_user_claims()),
    false
  )
$$;

create or replace function public.is_manager_or_above()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select role in ('manager', 'admin', 'super_admin') from public.current_user_claims()),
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
    from public.current_user_claims() c
    where c.team_id is not null
      and c.team_id = target_team_id
  )
$$;

-- Org-scoped profile list: evaluate current user once via current_user_claims().
drop policy if exists "profiles_select_org" on public.profiles;

create policy "profiles_select_org"
  on public.profiles
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.current_user_claims() c
      where profiles.organization_id = c.organization_id
        and (
          c.role in ('manager', 'admin', 'super_admin')
          or profiles.team_id = c.team_id
          or profiles.id = auth.uid()
        )
    )
  );

-- teams_select_org already covers org members; drop redundant correlated exists policy.
drop policy if exists "teams_select_member" on public.teams;
