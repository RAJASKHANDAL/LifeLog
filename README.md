# LIFELOG

**Your Time. Your Goals. Your Progress.**

A personal life-tracking and analytics web app built from the LIFELOG PRD. You write your own goals, record your full 24 hours, and get daily, weekly, monthly and yearly reports built from what you actually did.

## Run it

```bash
npm install
npm run db:migrate           # creates or updates the database tables
npm run dev                  # http://localhost:3000
npm run build && npm start   # production
```

It needs a `.env.local` file (never commit it):

| Variable | Where it comes from |
| --- | --- |
| `DATABASE_URL` | Neon: Connect, pooled connection string |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google Cloud Console: Google Auth Platform, Clients |
| `AUTH_SECRET` | any long random string, e.g. `npx auth secret` |
| `AUTH_TRUST_HOST=true` | only for `npm start` on your own computer |

Google only accepts sign-in from addresses listed on the client. For local use that is `http://localhost:3000/api/auth/callback/google`; add the same path on your real domain when you deploy.

## What's inside

| Area | Route |
| --- | --- |
| Landing page (GSAP: SplitText, ScrollTrigger pin and scrub, counters) | `/` |
| Sign in with Google | `/start` |
| Dashboard | `/dashboard` |
| 24-hour tracker | `/dashboard/tracker?date=yyyy-MM-dd` |
| Activity history | `/dashboard/activities` |
| Goals, goal detail, goal analytics | `/dashboard/goals`, `/dashboard/goals/[id]`, `/dashboard/goals/analytics` |
| Daily, weekly, monthly and yearly reports | `/dashboard/reports/*` |
| LIFELOG Wrapped | `/dashboard/wrapped` |
| Settings (preferences, export and import, example data) | `/dashboard/settings` |

**Stack:** Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, GSAP, Zustand, Prisma 7 + Neon Postgres, Auth.js, Recharts, date-fns, Lucide.

### Key files

- `src/lib/analytics.ts`: the single analytics engine. Activities are split into local days once, handling midnight crossings, and every report aggregates from that index. Reports are always derived, so editing history recalculates everything.
- `src/components/tracker/`: the 24-hour timeline and the add/edit popup. The popup has *start & end* and *start & duration* modes, overlap detection, and midnight crossing.
- `src/store/lifelog.ts`: the browser's working copy. Changes show at once, are saved by a server action, and are undone with a message if saving fails.
- `src/server/actions.ts`: every write. Each action reads the user from the session, validates its input, and only touches that user's rows.
- `src/server/auth.ts`, `src/server/data.ts`, `prisma/schema.prisma`: sign-in, loading a user's log, and the tables.

## Data & privacy

Each account's records are stored in Neon Postgres and are only readable by that account. **Settings → Export JSON** downloads a copy.

Records saved in the browser by the earlier version (`localStorage`) are offered for import on the dashboard after signing in. The local copy is removed only once the import succeeds.

## Product rules the code enforces

- No predefined goals, activities or categories. Every name is written by the user.
- Untracked time is shown as *untracked*, never as wasted. For today, only the hours that have already passed count as untracked.
- Tracking completion and goal progress are separate metrics. A goal is never auto-completed: progress and completion are set by the user.
- Calendar colours describe how complete the record is, not how good the day was.
