# Supabase — migrations & seed

All database schema changes go in **`supabase/migrations/`**.  
Auth demo users are seeded separately (Admin API) via `npm run seed:users`.

## Prerequisites

1. Env vars in **`.env.local`** (see `.env.example`)
2. [Supabase CLI](https://supabase.com/docs/guides/cli) via `npm install` in this folder
3. One-time link to your cloud project

## One-time: link project

From **`apps/web/`**:

```bash
npm install
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

**Project ref** = subdomain of your URL  
`https://abcdefghij.supabase.co` → ref is `abcdefghij`  
(Found in Supabase → **Project Settings → General → Reference ID**)

When prompted for the database password, use the password from your Supabase project (not the API keys).

## Apply migrations (remote)

From `apps/web/`:

```bash
npm run db:push
```

This applies every file in `supabase/migrations/` that is not yet on the linked project.

## Seed demo users (all roles)

```bash
npm run seed:users
```

Creates Auth users + `profiles` rows. Password: `password123`.

## Seed demo domain data (jobs, applications, assignments)

```bash
npm run seed:domain
```

Requires `seed:users` first. Populates candidate profiles, jobs, applications, interviews, and profile-bidder assignments for manager workflows.

## Full setup (migrate + seed)

```bash
npm run db:setup
```

## Other commands

| Command | Description |
|---------|-------------|
| `npm run db:status` | List applied migrations |
| `npm run db:migration:new -- add_notifications` | Create a new migration file |
| `npm run db:reset` | Reset **local** DB (if using `supabase start`) |

## Local Supabase (optional)

```bash
npx supabase start
npm run db:reset
npm run seed:users
```

Point `.env.local` at local URLs from `supabase start` output if you use this flow.

## Layout

```
supabase/
├── config.toml          # CLI config (migrations path: ./migrations)
├── migrations/          # Versioned SQL — source of truth
│   └── 20260321000000_init_auth_profiles.sql
├── seed.sql             # Placeholder (auth users use TS seed)
└── README.md
```

## Schema (v1)

**Migration 1 — auth**
- `organizations`, `teams`, `profiles` (1:1 with `auth.users`)
- RLS: users read own `profiles` row (required for login)

**Migration 2 — core domain**
- `candidate_profiles`, `candidate_profile_projects` — engineer bench profiles
- `profile_bidder_assignments` — manager assigns profiles → bidders
- `job_sources`, `scrape_runs`, `jobs`, `job_profile_tags`, `job_assignments`
- `applications`, `application_status_history`, `application_notes`
- `interviews`
- `notifications` (Realtime enabled), `audit_events`
- Storage bucket `resumes` (private, org-scoped paths)
