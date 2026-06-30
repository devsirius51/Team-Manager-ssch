-- Break RLS infinite recursion between candidate_profiles, applications, and interviews.
-- Cross-table checks use security definer helpers (bypass RLS as function owner).

create or replace function public.is_provider_of_candidate(candidate_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.candidate_profiles
    where id = candidate_id
      and provider_id = auth.uid()
  );
$$;

create or replace function public.application_bidder_id(app_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select bidder_id from public.applications where id = app_id;
$$;

create or replace function public.application_candidate_profile_id(app_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select candidate_profile_id from public.applications where id = app_id;
$$;

create or replace function public.user_can_access_application(app_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    where a.id = app_id
      and a.organization_id = public.current_user_org_id()
      and (
        public.is_manager_or_above()
        or a.bidder_id = auth.uid()
        or public.is_provider_of_candidate(a.candidate_profile_id)
        or exists (
          select 1
          from public.interviews i
          where i.application_id = a.id
            and i.caller_id = auth.uid()
        )
      )
  );
$$;

grant execute on function public.is_provider_of_candidate(uuid) to authenticated;
grant execute on function public.application_bidder_id(uuid) to authenticated;
grant execute on function public.application_candidate_profile_id(uuid) to authenticated;
grant execute on function public.user_can_access_application(uuid) to authenticated;

-- candidate_profiles: remove applications subquery (caused cycle)
drop policy if exists "candidate_profiles_select_org" on public.candidate_profiles;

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
    )
  );

-- applications: use security definer for provider check
drop policy if exists "applications_select_scoped" on public.applications;

create policy "applications_select_scoped"
  on public.applications
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or bidder_id = auth.uid()
      or public.is_provider_of_candidate(candidate_profile_id)
      or exists (
        select 1
        from public.interviews i
        where i.application_id = applications.id
          and i.caller_id = auth.uid()
      )
    )
  );

-- interviews: avoid selecting from applications under RLS
drop policy if exists "interviews_select_scoped" on public.interviews;

create policy "interviews_select_scoped"
  on public.interviews
  for select
  to authenticated
  using (
    organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or caller_id = auth.uid()
      or public.application_bidder_id(application_id) = auth.uid()
      or public.is_provider_of_candidate(
        public.application_candidate_profile_id(application_id)
      )
    )
  );

-- child tables: use security definer access check
drop policy if exists "application_status_history_select" on public.application_status_history;

create policy "application_status_history_select"
  on public.application_status_history
  for select
  to authenticated
  using (public.user_can_access_application(application_id));

drop policy if exists "application_status_history_insert" on public.application_status_history;

create policy "application_status_history_insert"
  on public.application_status_history
  for insert
  to authenticated
  with check (public.user_can_access_application(application_id));

drop policy if exists "application_notes_select" on public.application_notes;

create policy "application_notes_select"
  on public.application_notes
  for select
  to authenticated
  using (public.user_can_access_application(application_id));

drop policy if exists "application_notes_write" on public.application_notes;

create policy "application_notes_write"
  on public.application_notes
  for all
  to authenticated
  using (public.user_can_access_application(application_id))
  with check (public.user_can_access_application(application_id));
