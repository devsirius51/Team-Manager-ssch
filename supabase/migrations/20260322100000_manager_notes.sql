-- Manager notes on members and bench profiles

alter table public.profiles
  add column if not exists manager_notes text;

alter table public.candidate_profiles
  add column if not exists manager_notes text;
