-- Allow managers/admins (and assigned bidders) to insert application captures.
-- Previously insert was bidder-only, which blocked admin apply + extension capture.

drop policy if exists "application_captures_insert_bidder" on public.application_captures;

create policy "application_captures_insert_applicator"
  on public.application_captures
  for insert
  to authenticated
  with check (
    bidder_id = auth.uid()
    and organization_id = public.current_user_org_id()
    and (
      public.is_manager_or_above()
      or (
        public.current_user_role() = 'bidder'
        and exists (
          select 1
          from public.profile_bidder_assignments pba
          where pba.bidder_id = auth.uid()
            and pba.candidate_profile_id = candidate_profile_id
        )
      )
    )
  );
