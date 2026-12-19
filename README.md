# Event Registration Dashboard (Next.js + Supabase)

Calendar-style event dashboard (same design as the old app). Manage events from `/admin`.

## Structure

```
app/
  layout.tsx            page shell (Inter font)
  globals.css           all styles
  page.tsx              public dashboard + registration modal
  admin/page.tsx        admin: add / edit / delete events
  api/
    health/route.ts            GET  /api/health
    events/route.ts            GET list, POST create (admin)
    events/[id]/route.ts       GET one, PUT update (admin), DELETE (admin)
    events/[id]/register/route.ts   POST register (takes a seat, calls n8n)
    admin/check/route.ts       POST verify admin password
lib/
  supabaseServer.ts     server-only Supabase client (service-role key)
  adminAuth.ts          ADMIN_PASSWORD check
  validate.ts           form validation
  format.ts             date / time / seat helpers
  types.ts              EventRow type
supabase/events.sql     table + the 21 events from the old SQLite events.db
env.local.example       copy to .env.local
```

## Setup

1. Supabase → SQL Editor → paste and run `supabase/events.sql` (creates the `events` table and loads the old data).
2. Copy `env.local.example` to `.env.local` and fill in the values.
3. `npm install` then `npm run dev` → http://localhost:3000
4. Deploy on Vercel with the same environment variables.

All database access happens in the server route handlers with the service-role key,
so the browser never talks to Supabase directly. Keep Row Level Security **enabled** on `events`
(no public policies are needed).
=======
# Event-Registration
