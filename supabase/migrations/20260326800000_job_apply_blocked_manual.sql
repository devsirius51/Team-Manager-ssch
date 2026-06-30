-- Distinguish manager/admin manual team flags from bidder profile-tag sync.

alter table public.jobs
  add column if not exists apply_blocked_manual boolean not null default false;

comment on column public.jobs.apply_blocked_manual is
  'True when a manager/admin set apply_blocked_* directly; not cleared by profile-tag sync';
