-- Snapshot JD + durable resume file per application (new applies from feature launch onward)
alter table public.applications
  add column if not exists job_description_snapshot text,
  add column if not exists resume_storage_path text;
