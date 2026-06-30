# Agency Hub — Web App

Next.js fullstack app for the agency management platform. **UI is built** with mock data; **backend integration** (Supabase Auth, Postgres, Realtime) is the next phase.

## Stack (target)

| Layer | Technology |
|-------|------------|
| App + API | **Next.js** (App Router, Route Handlers) on **Vercel** |
| Database | **Supabase** (PostgreSQL) |
| Auth | **Supabase Auth** + role-based access in app + RLS |
| Realtime | **Supabase Realtime** (in-app notifications) |
| Files | **Supabase Storage** (resumes) |

See [docs/tech-stack-and-api.md](../../docs/tech-stack-and-api.md) and [docs/approach.md](../../docs/approach.md).

## Run locally

```bash
cd apps/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Backend setup (Supabase Auth)

From **`apps/web/`**:

1. Env vars in `.env.local` (see `.env.example`)
2. One-time link: `npx supabase login` then `npx supabase link --project-ref YOUR_REF`
3. Migrate: `npm run db:push`
4. Seed: `npm run seed:users` (or `npm run db:setup` for both)

See [`supabase/README.md`](supabase/README.md) for details.

Without env vars, the app uses **mock cookie auth** for UI-only development.

## Demo login

Password for all accounts: `password123`

| Role | Email |
|------|-------|
| Bidder | bidder@agency.com |
| Caller | caller@agency.com |
| Profile Provider | provider@agency.com |
| Manager | manager@agency.com |
| Admin | admin@agency.com |
| Super Admin | super@agency.com |

The login page also has **quick demo buttons** to sign in as each role instantly.

## Current features (UI)

- Role-based left sidebar navigation
- Role-specific dashboards
- Job pool, applications, interviews, profiles
- Manager/admin: assignments, team roster, members, job sources, reports, audit
- Mock auth fallback when Supabase env vars are missing
- Supabase Auth login for all roles when configured (`profiles` + RLS)

## Next steps

1. Wire remaining pages to Supabase (replace `src/lib/mock/*`)
2. Add Realtime notifications (`notifications` table)
3. Implement Route Handlers under `src/app/api/v1/`
