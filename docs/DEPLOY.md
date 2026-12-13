# Deployment Guide — Forgeline Academy

Production topology: **Next.js frontend on Vercel**, **Express API as a
Vercel serverless function** (`backend/api/index.ts`), **Supabase** for
Postgres/Auth/Storage.

- Frontend: https://lms-alchemist-digital-solution.vercel.app
- Backend: https://lms-alchemist-digital-solution-3tmv.vercel.app

---

## 1. Supabase setup (one-time)

1. Create a project at https://supabase.com.
2. **SQL Editor → run `supabase/schema.sql`** (idempotent — safe to re-run).
   It creates tables, RLS policies, RPCs, grants and the storage buckets.
3. **Storage buckets** (created by the schema):
   - `thumbnails` — **public** read, authenticated write (admins/instructors)
   - `lesson-videos`, `lesson-resources`, `submissions`,
     `receipts-certificates` — **private**; all reads go through 60-second
     signed URLs minted by the API.
4. **Disable public sign-up**: Dashboard → Authentication → Sign In / Up →
   Email → turn **OFF** "Allow new users to sign up". Accounts are created
   only through the backend:
   - students self-register via `POST /api/v1/auth/register` (role is forced
     to `student` server-side),
   - instructors and admins are created by admins via
     `register-instructor` / `register-student`.
5. **Seed** (optional, dev/staging only):

   ```bash
   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SEED_PASSWORD=... \
     node --experimental-strip-types scripts/seed.ts
   # production requires the explicit --force flag
   ```

   The seed creates 1 admin, 2 instructors and 8 students through the Auth
   admin API (role stored in `app_metadata` only) plus the demo catalog.

## 2. Backend → Vercel

Import the repo as a new project with these settings:

- **Root Directory:** `backend`
- **Framework:** Other (the function is `api/index.ts`; `vercel.json`
  rewrites `/api/v1/*` to it)
- **Build command:** `npm run build` (tsc → `dist/`)

### Environment variables (Project → Settings → Environment Variables)

| Variable | Value |
|---|---|
| `SUPABASE_URL` | `https://<project>.supabase.co` |
| `SUPABASE_ANON_KEY` | anon key (public, safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | service-role key (**secret — never expose**) |
| `CORS_ORIGINS` | exact frontend origin, **no trailing slash** — e.g. `https://lms-alchemist-digital-solution.vercel.app` |
| `FRONTEND_URL` | same frontend origin (used inside generated PDFs) |
| `NODE_ENV` | `production` |
| `STORAGE_MODE` | `supabase` |
| `AUTH_MODE` | `supabase` |
| `API_PUBLIC_URL` | backend's own `https://<backend>.vercel.app` (local-storage file URLs only; harmless on Vercel) |
| `SMTP_HOST` | SMTP server (e.g. `smtp-relay.brevo.com` or `smtp.gmail.com`) — optional |
| `SMTP_PORT` | `587` (or `465` for implicit TLS) |
| `SMTP_USER` | SMTP login (Brevo SMTP key / Gmail address) |
| `SMTP_PASS` | SMTP password / app password |
| `MAIL_FROM` | sender, e.g. `Forgeline Academy <no-reply@yourdomain.com>` |

SMTP is optional: without it, approval emails are skipped with a warning —
approvals still work, the admin UI shows "Approved, but the email could not
be sent". Sends are awaited with an 8s timeout so Vercel doesn't freeze
them mid-flight.

**Redeploy after every env change** — Vercel does not restart running
functions when env vars change, and `NEXT_PUBLIC_*` values are inlined at
build time.

### Production guards

`backend/src/config.ts` refuses to boot in production unless
`AUTH_MODE=supabase` **and** `STORAGE_MODE=supabase`. The in-memory rate
limiter is **per serverless instance** — it is a first line of defense
only; real protection comes from Supabase RLS, storage policies and the
stricter auth rate limits plus Supabase Auth's own limits.

### Large uploads

Vercel rejects request bodies over ~4.5 MB. Videos, resources and
assignment submissions therefore use direct-to-Storage uploads:

1. `POST /api/v1/uploads/sign` — auth + role + file-type/size checks →
   returns a Supabase `createSignedUploadUrl`, bucket and object path.
2. Browser uploads the file **directly to Supabase Storage** (progress bar
   in the UI).
3. `POST /api/v1/uploads/confirm` — verifies the object exists, then saves
   the path in the DB.

Thumbnails (≤ 2 MB) still go through Express multipart. The legacy
multipart endpoints remain for `STORAGE_MODE=local` development only.

## 3. Frontend → Vercel

Import the repo as a second project:

- **Root Directory:** `frontend`
- **Framework:** Next.js (auto-detected)

### Environment variables

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `NEXT_PUBLIC_API_URL` | backend origin, **no trailing slash, no `/api/v1`** — e.g. `https://lms-alchemist-digital-solution-3tmv.vercel.app` |

The production build **fails** if any of these is missing — there is no
mock fallback. `next.config.mjs` also derives the CSP `connect-src` /
`img-src` / `media-src` hosts from these values.

**Redeploy after every env change.**

## 4. Post-deploy verification

```bash
# Backend health
curl https://<backend>.vercel.app/api/v1/health
# → {"data":{"ok":true},"error":null}

# CORS preflight — must return exactly ONE Access-Control-Allow-Origin
curl -i -X OPTIONS https://<backend>.vercel.app/api/v1/health \
  -H "Origin: https://<frontend>.vercel.app" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: authorization"
```

Then log in as each seeded role and smoke-test: dashboard load, a video
upload, a PDF resource, a quiz attempt, certificate issue + `/verify`,
messaging and announcements.
