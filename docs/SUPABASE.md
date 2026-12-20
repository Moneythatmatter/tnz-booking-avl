# Supabase setup

This app shares a Supabase project with FMR.

| Table | Usage |
|--------|--------|
| `tour_operators` | Travel agent / tour operator master data (read + create/update from TNX admin via service role; not deleted from TNX). Optional `market_segment_id` → `tnx_market_segments` (run `supabase/migrations/005_tour_operators_market_segment.sql` if missing). |

`user_profiles` and other FMR tables are **not** queried.

## New tables (run SQL once)

**Single script:** open `supabase/tnx_full_setup.sql` in the Supabase **SQL editor** and run the whole file.

(Individual files under `supabase/migrations/` are the same schema split into steps.)

## Environment

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (not used for sensitive reads today; reserved for future client features)
- `SUPABASE_SERVICE_ROLE_KEY` — **server only**, never expose to the browser
- `AUTH_SECRET` — at least 32 characters for API session cookies

Restart `npm run dev` after changing env.

## Default admin (development)

After tables exist, seed the first admin:

```bash
npm run seed:admin
```

Or run the insert block at the end of `supabase/tnx_full_setup.sql` (section 6) in the SQL editor.

| Email | Password |
|--------|----------|
| `tnx-admin@gmail.com` | `123456` |

Sign in at `/login`. Change this password in production.

## Security

- All data access from Route Handlers uses `getSupabaseAdmin()` (`SUPABASE_SERVICE_ROLE_KEY`).
- RLS is enabled on TNX tables with **no** policies for `anon` / `authenticated`; direct client reads are revoked where migrations run.
- Passwords for agents are stored only in `tnx_travel_agent_auth.password_hash` (bcrypt).
- **Rotate** the service role key if it was ever committed or shared publicly.