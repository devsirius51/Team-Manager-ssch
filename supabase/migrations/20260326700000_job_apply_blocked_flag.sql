-- Org-wide job flag when any bidder could not apply (shared across team members).

alter table public.jobs
  add column if not exists apply_blocked_reason text,
  add column if not exists apply_blocked_at timestamptz,
  add column if not exists apply_blocked_by_id uuid references public.profiles (id) on delete set null;

comment on column public.jobs.apply_blocked_reason is
  'Team-visible flag: reason id when a bidder could not apply; synced from job_profile_tags';
comment on column public.jobs.apply_blocked_at is 'When the job was first flagged as not applicable by the team';
comment on column public.jobs.apply_blocked_by_id is 'Member who first flagged this job for the team';

create index if not exists jobs_apply_blocked_idx
  on public.jobs (organization_id, apply_blocked_at desc nulls last)
  where apply_blocked_reason is not null;

-- Backfill from existing per-profile couldn't-apply tags
update public.jobs j
set
  apply_blocked_reason = flagged.skip_reason,
  apply_blocked_at = coalesce(j.apply_blocked_at, flagged.updated_at),
  apply_blocked_by_id = coalesce(j.apply_blocked_by_id, null)
from (
  select distinct on (jpt.job_id)
    jpt.job_id,
    jpt.skip_reason,
    jpt.updated_at
  from public.job_profile_tags jpt
  where jpt.applied = false
    and jpt.skip_reason is not null
    and jpt.skip_reason <> '__eligible__'
    and jpt.skip_reason not in ('onsite', 'hybrid', 'expired', 'no_matching_profile')
  order by jpt.job_id, jpt.updated_at desc
) flagged
where j.id = flagged.job_id
  and j.apply_blocked_reason is null;
