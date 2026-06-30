-- Application capture proofs (extension screenshots before external submit)

create table public.application_captures (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  job_id uuid not null references public.jobs (id) on delete restrict,
  candidate_profile_id uuid not null references public.candidate_profiles (id) on delete restrict,
  bidder_id uuid not null references public.profiles (id) on delete restrict,
  application_id uuid references public.applications (id) on delete set null,
  page_url text not null,
  page_title text,
  capture_type text not null default 'pre_submit'
    check (capture_type in ('pre_submit', 'confirmation')),
  storage_path text not null,
  file_name text not null,
  mime_type text not null default 'image/png',
  captured_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index application_captures_bidder_created_idx
  on public.application_captures (bidder_id, created_at desc);

create index application_captures_job_profile_idx
  on public.application_captures (job_id, candidate_profile_id, created_at desc);

alter table public.application_captures enable row level security;

create policy "application_captures_select_scoped"
  on public.application_captures
  for select
  to authenticated
  using (
    bidder_id = auth.uid()
    or public.is_manager_or_above()
    or (
      public.current_user_role() = 'profile_provider'
      and candidate_profile_id in (
        select cp.id
        from public.candidate_profiles cp
        where cp.provider_id = auth.uid()
      )
    )
  );

create policy "application_captures_insert_bidder"
  on public.application_captures
  for insert
  to authenticated
  with check (
    bidder_id = auth.uid()
    and public.current_user_role() = 'bidder'
  );

-- Private bucket for capture screenshots (PNG / WebP / PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'application-proofs',
  'application-proofs',
  false,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

create policy "application_proofs_select_org_member"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'application-proofs'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );

create policy "application_proofs_insert_org_member"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'application-proofs'
    and (storage.foldername(name))[1] = public.current_user_org_id()::text
  );
