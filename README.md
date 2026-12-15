# Forgeline Academy

A role-based Learning Management System for a Pakistani coding academy — public course catalog, admin/instructor/student portals, video lessons, assignments & quizzes, attendance, fees with receipts, certificates with public verification, and 1-on-1 messaging.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind · Express + TypeScript API · Supabase (PostgreSQL + Auth + Storage) · pdfkit + qrcode for documents.

## Features by role

| Admin | Instructor | Student |
|---|---|---|
| Student registration & profiles | Own course/module/lesson builder | Enrolled course catalog |
| Batch CRUD, roster, capacity | Draft/publish toggle, reorder | Locked video player + progress |
| Attendance grid (P/A/L) | Assignments & quiz builder | Assignment submission (file/GitHub) |
| Fee ledger + payment recording | Grading with feedback | Quiz attempts (server-scored) |
| Announcements to any batch | Announcements to own batches | Announcements feed + unread badges |
| Analytics dashboard | Scoped analytics | Certificate checklist + PDF |
| Certificate oversight | Submission file review | Schedule, messages, settings |

## Architecture

```
┌────────────┐   HTTPS + Bearer JWT   ┌──────────────────┐
│  Browser   │ ─────────────────────▶ │  Next.js (Vercel)│
│            │                        │  frontend/       │
└────────────┘                        └────────┬─────────┘
                                               │ NEXT_PUBLIC_API_URL
                                               ▼
                                    ┌──────────────────────┐
                                    │ Express API (Vercel) │
                                    │  backend/  :4000     │
                                    │  helmet · cors · zod │
                                    │  rate limits · pdfkit│
                                    └──────────┬───────────┘
                                               │ user JWT (RLS client)
                                               │ service key (privileged only)
                                               ▼
                          ┌────────────────────────────────────┐
                          │  Supabase                          │
                          │  PostgreSQL + RLS on EVERY table   │
                          │  Auth (JWT, role in app_metadata)  │
                          │  Storage (5 private/public buckets)│
                          └────────────────────────────────────┘
```

RLS sits in Postgres: the API forwards the **user's JWT** on every normal query, so row-level policies are the last line of defense even if an API check is missed. The service-role key exists only inside the API for privileged operations (creating auth users, issuing certificates, signing file URLs, public verify).

## Security model

- **Auth:** Supabase Auth JWT verified via `auth.getUser(token)`; role read from `app_metadata.role` (never `user_metadata`), mirrored to `profiles.role`.
- **RLS:** enabled on all 23 tables + storage buckets; helpers `current_role()`, `is_admin()`, `is_instructor_of_batch()`, `is_enrolled_in_course()`.
- **Validation:** zod on every body/param/query; PK phone, https-only links, marks ≤ max, future deadlines.
- **Uploads:** multer memory storage, MIME **and** extension allow-list, server-side re-validation, `{bucket}/{uuid}/{rand}.{ext}` paths.
- **Files:** private buckets served via 60-second signed URLs only.
- **Certificates:** random `FGL-YYYY-####` IDs, issued once per student+course, public verify exposes safe fields only (SECURITY DEFINER RPC).
- **Transport:** helmet, strict CORS (frontend origin only), `trust proxy`, 1 MB JSON limit, global + stricter auth/verify/message rate limits, central error handler (no stack/SQL leaks), request-id logs without bodies.
- **Rate limits on serverless:** the in-memory limiter is **per instance** — on Vercel each cold start gets a fresh counter, so it is a first line of defense only. Real protection comes from Supabase RLS/storage policies, the service-role boundary, and Supabase Auth's own limits.
- **Enrolment funnel:** landing CTAs → `/register?course=<slug>` → account request (student/instructor) → **admin approves** (Admin → Requests → Accounts) → student **Browse courses** → enrolment request (batch + fee plan) → **admin approves** (Requests → Enrolment; atomic `approve_enrollment_request()` RPC creates enrollment + fee plan + unpaid payment + seat increment) → fee due in `/student/fees` → student submits payment request **with transaction reference** → admin approves → payment recorded. Admin walk-in registration (`/auth/register-student`) still works unchanged. Payment instructions are admin-editable (Admin → Settings) and shown on the student Fees page.
- **Registration approval:** public signups (student or instructor) are created with `ban_duration` and `profiles.status='pending'` — they cannot sign in or call the API until an admin approves under **Admin → Requests** (`GET/POST /admin/registrations*`). Approve unbans + emails the user; reject keeps the ban + emails the reason; rejected requests can be deleted so the email can re-register. `requireAuth` returns `403 ACCOUNT_NOT_APPROVED` for any non-approved profile (defense in depth). Approval columns are trigger-guarded — users can never change their own status/role.
- **Email:** `backend/src/services/mailer.ts` (nodemailer) sends the received/approved/rejected emails. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` — works with **Brevo SMTP** (SMTP key as password) or **Gmail app passwords**. Without SMTP the sends are skipped with a warning and the admin UI shows "Approved, but the email could not be sent".

## Folder structure

```
/
├── frontend/          Next.js app (Vercel root directory)
│   ├── app/           routes: admin/, instructor/, student/, verify/, login/
│   ├── components/    domain + shared UI
│   ├── lib/           api services, auth, validation, types
│   └── proxy.ts       session + role route guards
├── backend/           Express API (Vercel serverless root directory)
│   └── src/{config,middleware,routes,controllers,services,validation,utils}
├── supabase/
│   ├── schema.sql     idempotent schema + RLS + helpers + RPCs
│   ├── seed.sql       SQL-editor seed (static catalog)
│   └── rls-tests.sql  7 RLS proofs (all passing)
├── scripts/
│   ├── seed.ts        service-role seeder (auth users + catalog)
│   └── smoke-test.sh  post-deploy API checks
├── render.yaml        Render blueprint
├── docs/screenshots/  UI screenshots (placeholders)
└── README.md
```

## Local setup

```bash
# 1. Install both apps
cd frontend && npm install
cd ../backend && npm install

# 2. Env files
cp frontend/.env.example frontend/.env      # fill NEXT_PUBLIC_*
cp backend/.env.example backend/.env        # fill SUPABASE_* + CORS_ORIGINS

# 3. Database — Supabase dashboard → SQL editor
#    paste supabase/schema.sql, run once (idempotent)
#    IMPORTANT: keep public sign-up DISABLED
#    (Authentication → Sign In / Providers → Email → "Allow new users to
#    sign up" OFF). Accounts are created only through our backend —
#    anyone can REQUEST an account (student or instructor) via
#    POST /auth/register, but it stays banned + 'pending' until an admin
#    approves it under Admin → Requests. Admins create accounts directly.

# 4. Seed — creates 7 auth users + full catalog
cd ..
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SEED_PASSWORD=ChangeMe!2026 \
  npx tsx scripts/seed.ts
# (or run supabase/seed.sql in the SQL editor for static data only)

# 5. Run both
cd backend && npm run dev     # API → http://localhost:4000/api/v1
cd frontend && npm run dev    # Web → http://localhost:3000
```

For a **fully local** stack without Supabase Auth/Storage: run Postgres + PostgREST, set `AUTH_MODE=local-jwt` and `STORAGE_MODE=local` in `backend/.env` (dev only — never production).

## Environment variables

### Frontend (`frontend/.env`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (also CSP `connect-src`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (RLS is the gate) |
| `NEXT_PUBLIC_API_URL` | Express API base, no trailing slash |
| `NEXT_PUBLIC_SHOW_DEMO_LOGINS` | Show demo credential hints on `/login` |

### Backend (`backend/.env`)

| Variable | Purpose |
|---|---|
| `SUPABASE_URL` | Same project URL |
| `SUPABASE_ANON_KEY` | Verifies user JWTs |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** privileged client |
| `PORT` | Listen port (platform injects it) |
| `NODE_ENV` | `production` on Vercel |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `FRONTEND_URL` | Used in certificate PDF verify links |
| `RATE_LIMIT_*` | Window/max ceilings |
| `STORAGE_MODE` | `supabase` (prod) / `local` (dev) |
| `POSTGREST_BARE`, `AUTH_MODE` | Local-dev only |
| `SEED_PASSWORD` | Password for seeded users |

## Database setup (production Supabase)

1. Create a project → **SQL Editor** → paste `supabase/schema.sql` → Run. It is idempotent and creates all tables, enums, indexes, triggers, RLS policies, helper functions, analytics RPCs, and storage buckets.
2. If buckets weren't created (older Postgres without the `storage` schema stub), create them manually: `thumbnails` (public), `lesson-videos`, `lesson-resources`, `submissions`, `receipts-certificates` (all private).
3. Verify RLS is on everywhere:

```sql
select tablename from pg_tables
where schemaname='public' and rowsecurity = false;
-- expected: 0 rows
```

4. Seed: `SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… SEED_PASSWORD=… npx tsx scripts/seed.ts`

### Prove the anon key sees nothing sensitive

```bash
ANON=your-anon-key; URL=https://your-project.supabase.co
curl "$URL/rest/v1/payments?select=*" -H "apikey: $ANON"        # → []
curl "$URL/rest/v1/profiles?select=*" -H "apikey: $ANON"        # → [] (or minimal public fields only)
curl "$URL/rest/v1/lessons?select=*&status=eq.draft" -H "apikey: $ANON"  # → []
```

## Seeding

`scripts/seed.ts` uses the **service role** to create confirmed auth users, then inserts the catalog (courses, modules, lessons with YouTube URLs, batches, enrollments, payments, attendance, assignments, a quiz, submissions, messages, announcements, one issued certificate `FGL-2026-0418`). Re-running is safe (deterministic UUIDs).

`scripts/smoke-test.sh` verifies the deployed API end-to-end:

```bash
API_URL=https://forgeline-api.onrender.com \
SUPABASE_URL=https://your-project.supabase.co \
SUPABASE_ANON_KEY=... \
./scripts/smoke-test.sh
```

## Test credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@forgeline.test` | `SEED_PASSWORD` env value |
| Instructor | `instructor@forgeline.test` | same |
| Instructor 2 | `instructor2@forgeline.test` | same |
| Student | `student@forgeline.test` | same |
| Student 2–4 | `student2..4@forgeline.test` | same |

All seeded users share the `SEED_PASSWORD` you chose (documented default `ChangeMe!2026` — **change it**).

## Live links

- Frontend: `https://<your-app>.vercel.app` *(placeholder)*
- API health: `https://<your-api>.onrender.com/api/v1/health` *(placeholder)*

## API overview

All routes under `/api/v1`, `{ data, error }` envelope, Bearer JWT required unless noted.

| Method | Path | Roles |
|---|---|---|
| GET | `/health` | public |
| GET | `/auth/me` | any |
| POST | `/auth/register-student` | admin |
| GET | `/students`, `/profiles` | scoped |
| PATCH | `/profile` | any (self) |
| GET/POST | `/courses`, `/courses/picker` | scoped / admin+instructor |
| PATCH | `/courses/:id`, `/courses/:id/toggle-status` | owner/admin |
| POST | `/courses/:id/instructor`, `/courses/:id/thumbnail` | admin / owner |
| GET/POST/PATCH/DELETE | `/modules…`, `/courses/:id/modules/reorder` | owner/admin |
| GET/POST/PATCH/DELETE | `/lessons…`, `/courses/:id/lessons/reorder` | scoped / owner |
| POST | `/lessons/:id/video`, `/lessons/:id/resources` | owner |
| GET | `/lessons/:id/video-url`, `…/resources/:rid/url` | enrolled+published |
| GET/POST | `/progress`, `/progress/lessons/:id/complete` | scoped / student |
| GET/POST/DELETE | `/assignments…`, `/assignments/:id/questions` | scoped / owner |
| POST | `/assignments/:id/quiz-attempt` | student |
| GET/POST | `/submissions` | scoped / student |
| PATCH | `/submissions/:id/grade` | owner/admin |
| GET | `/submissions/:id/file-url` | owner/admin/student(self) |
| GET | `/certificates/me`, `/certificates/:id.pdf` | owner/admin |
| GET | `/public/verify/:certificateId` | **public**, rate-limited |
| GET/POST | `/conversations…`, `/conversations/:id/messages` | participants |
| GET/POST | `/announcements…`, `/announcements/:id/read` | audience / author |
| GET | `/notifications/unread` | any |
| GET | `/analytics/admin`, `/analytics/instructor` | admin / instructor |
| GET | `/catalog/courses` | student (published + batches + own flags) |
| POST/GET | `/enrollment-requests`, `/enrollment-requests/:id/cancel` | student |
| GET/POST | `/admin/enrollment-requests…/approve|reject` | admin |
| GET | `/payment-instructions` | any authed |
| GET/PUT | `/admin/settings/payment-instructions` | admin |
| GET | `/batches…`, `/attendance…`, `/payments…` | scoped (Step 2) |

## Screenshots

| Admin Dashboard | Course & Lesson Builder |
|---|---|
| ![Admin Dashboard](docs/screenshots/admin-dashboard.png) | ![Course Builder](docs/screenshots/course-builder.png) |

| Student Video Player | Messaging Inbox |
|---|---|
| ![Student Player](docs/screenshots/student-player.png) | ![Messaging](docs/screenshots/messaging-inbox.png) |

## Deployment

- **Frontend → Vercel:** root directory `frontend`, build `npm run build`, env: the 3 `NEXT_PUBLIC_*` vars. Framework preset: Next.js.
- **Backend → Vercel (current production):** `backend/` ships a serverless wrapper (`backend/api/index.ts` + `backend/vercel.json`). Create a Vercel project with **Root Directory = `backend`**. Large files bypass the ~4.5 MB body limit via signed direct-to-Storage uploads (`POST /uploads/sign` → browser → `POST /uploads/confirm`). Full env-var list and verification steps: **`docs/DEPLOY.md`**.
- **Backend → Render (alternative):** `render.yaml` blueprint (rootDir `backend`, `npm ci && npm run build`, `npm start`, health check `/api/v1/health`). Set the `sync:false` env vars in the dashboard.
- **Supabase Auth checklist:** Dashboard → Authentication → URL Configuration → **Site URL** = Vercel URL; **Redirect URLs** add it too. Seeded users are email-confirmed, so no confirmation email is needed for them.
- **Cold starts:** Render free tier sleeps after ~15 min idle — the first request can take **30–60 s**. `/api/v1/health` wakes it.

## Known limitations

- The app runs **only** in real Supabase mode — there is no mock/demo fallback. Missing `NEXT_PUBLIC_*` env vars fail the production build (dev shows a configuration-error page).
- Public self-registration is **student or instructor with admin approval** — accounts stay banned until approved under Admin → Requests. Keep Supabase "Allow new users to sign up" **disabled**.
- `STORAGE_MODE=local` + `AUTH_MODE=local-jwt` exist **only** for local dev without Supabase; production must use real Supabase.
- Quiz time-limit enforcement trusts client-reported `elapsed_seconds` (+60 s grace) — acceptable for MVP, tighten with server-side attempt sessions later.
- Realtime messaging badges are poll-based; Supabase Realtime is a future upgrade.
- Replacing a lesson video does **not** delete the previous file from Storage — old objects remain until cleaned up manually (same for replaced resources/submissions).
- Certificate PDFs are also visible to the owning instructor (in addition to the student and admins).
- `npm audit` may flag transitive dev deps; run `npm audit fix` before release if desired.

## License

Private — Forgeline Academy / Alchemist Digital Solution. All rights reserved.
