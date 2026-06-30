-- Contact info for external bidders (and optional on other roles)

alter table public.profiles
  add column if not exists telegram_username text;

comment on column public.profiles.telegram_username is 'Telegram handle without @ — used for external bidder contact';
