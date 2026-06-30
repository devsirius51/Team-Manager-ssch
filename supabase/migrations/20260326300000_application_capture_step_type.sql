-- Allow intermediate step captures during multi-page applications

alter table public.application_captures
  drop constraint if exists application_captures_capture_type_check;

alter table public.application_captures
  add constraint application_captures_capture_type_check
  check (capture_type in ('pre_submit', 'confirmation', 'step'));

comment on column public.application_captures.capture_type is
  'step = mid-application screen; pre_submit = filled form before final submit; confirmation = after submit';
