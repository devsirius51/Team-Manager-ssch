-- Caller-specific fields on auth profiles (nullable; used when role = caller)

alter table public.profiles
  add column if not exists phone text,
  add column if not exists country text,
  add column if not exists timezone text,
  add column if not exists linkedin_url text,
  add column if not exists main_skills text[] not null default '{}',
  add column if not exists years_experience int;

comment on column public.profiles.main_skills is 'Primary skills for callers — interview coaching / technical domains';
comment on column public.profiles.years_experience is 'Years of relevant experience (callers)';
