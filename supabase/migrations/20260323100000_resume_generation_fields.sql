-- Fields used by AI resume generation (ported from resume-generator)
alter table public.candidate_profiles
  add column if not exists resume_source_text text,
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists city text,
  add column if not exists state text;
