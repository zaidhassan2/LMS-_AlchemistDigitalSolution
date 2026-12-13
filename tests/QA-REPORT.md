# Forgeline Academy — Pre-Production QA / Security Report

- **Date:** 2026-12-13
- **Branch:** `int`
- **Base commit:** `0846e6a8` (all QA changes are uncommitted)
- **Environment:** local Postgres + PostgREST (`:3100`) + API (`:4100`) + Next production server (`:3001`)
- **Auth mode:** local HS256 JWTs (`AUTH_MODE=local-jwt`); no local GoTrue/Supabase Auth
- **Storage mode:** local HMAC-signed files; no local Supabase Storage API
- **Constraint honored:** the PC was not rebooted or shut down.

## Executive decision

**Conditional GO for staging/pre-production. NO-GO for public production launch yet.**

All Critical/High defects that are reproducible in the local stack were fixed and re-tested. No known Critical/High application or RLS defect remains in the locally exercised paths.

Production launch is blocked until the items marked **NOT TESTED** below are exercised in a real Supabase/Render/Vercel environment, especially real Auth, email, Storage RLS, and deployment behavior.

## Coverage

| Layer | What was exercised | Result | Evidence |
|---|---|---:|---|
| API / IDOR / business rules | 162 checks across auth, profiles, courses, lessons, uploads, quizzes, submissions, payments, certificates, messaging, announcements | **162 passed, 0 failed, 1 warning** | `tests/artifacts/api-security.json` |
| Direct DB / RLS | 46 checks using PostgREST + anon key + each user JWT | **46/46 passed** | `tests/artifacts/rls.json` |
| Role × endpoint matrix | 73 routes × 6 identities (noauth, invalid, expired, admin, instructor, student) = 438 probes | **73 routes, 0 mismatches** | `tests/artifacts/role-matrix.json`, `.md` |
| Concurrency / integrity | parallel payments, certificate issuance, lesson completion, reorder duplicate IDs | **12/12 passed** | `tests/artifacts/concurrency.json` |
| Rate limiting | auth, verify, message, global limiter on a normal-limiter instance (`:4200`) | **19/19 passed** | `tests/artifacts/rate-limits.json` |
| UI E2E | 103 checks: routes, role guards, mobile viewport, accessibility names | **103/103 passed** (mock/demo frontend only) | `tests/artifacts/mock-ui.json` |
| Smoke | health, unauthenticated 401, public certificate verification, safe-field allowlist | **3/3 passed**; live password-grant tests skipped (no `SUPABASE_URL`) | `tests/artifacts/smoke.txt` |
| Secret scan | every git revision + working tree, high-signal credential patterns | **0 matches** | `tests/artifacts/secrets.txt` |
| Dependency audit | backend + frontend production dependency graphs | **0 vulnerabilities** (239 / 508 deps) | `tests/artifacts/dependencies.json`, `.txt` |
| Storage policy shape | static SQL review of private-bucket read policies | **8/8 static checks**; runtime Storage RLS **NOT TESTED** | `tests/artifacts/storage-policy-static.txt` |
| Build / static | backend `tsc --noEmit`, frontend ESLint, production Next build (33 routes), `git diff --check` | **pass** | operator logs |

**Total executed assertions/probes (excluding static SQL shape checks): 783, with 0 failures and 1 known data warning.**

## Role × endpoint matrix (condensed)

Full per-route matrix: `tests/artifacts/role-matrix.md`.

| Area | Routes | Public | Any auth | Admin | Admin + instructor | Admin + student | Student |
|---|---:|---:|---:|---:|---:|---:|---:|
| health | 1 | 1 | 0 | 0 | 0 | 0 | 0 |
| auth | 4 | 1 | 1 | 2 | 0 | 0 | 0 |
| profiles | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| batches / attendance | 9 | 0 | 5 | 3 | 1 | 0 | 0 |
| courses / lessons | 27 | 0 | 10 | 1 | 15 | 0 | 1 |
| assessments | 9 | 0 | 4 | 0 | 3 | 0 | 2 |
| certificates | 2 | 0 | 2 | 0 | 0 | 0 | 0 |
| comms | 11 | 0 | 10 | 0 | 1 | 0 | 0 |
| payments | 3 | 0 | 0 | 1 | 0 | 2 | 0 |
| analytics | 2 | 0 | 0 | 1 | 1 | 0 | 0 |
| public | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| **Total** | **73** | **4** | **35** | **8** | **21** | **2** | **3** |

The matrix proves route-level status behavior. Object-level authorization is covered separately by `tests/security/20-api.js` and `tests/security/10-rls.js` (IDOR, cross-tenant reads/writes, direct PostgREST abuse).

## Fixed findings

| ID | Severity | Finding / root cause | Fix (diff) | Re-test evidence |
|---|---|---|---|---|
| C-01 | Critical | Students could `SELECT quiz_questions.correct_index` through PostgREST. Table-level SELECT exposed the answer key. | Revoked table SELECT from `anon/authenticated`; granted only safe columns; API reads answer keys via service role after authorization. `supabase/schema.sql`, `tests/fixes/hardening.sql`, `backend/src/services/assessments.ts`. | API: “quiz answer key is absent”; RLS: student cannot read `correct_index`; owning instructor still receives it. |
| C-02 | Critical | Students could insert/update `quiz_attempts` with arbitrary `score`/`passed`; count-then-insert allowed concurrent bypass of the 3-attempt limit. | Revoked client writes; server-only scoring through `record_quiz_attempt()`; advisory lock + `trg_quiz_attempt_limit`. | API: 3 successes and 3×`429` under parallel submission; direct client write blocked. |
| C-03 | Critical | Students could `PATCH` their own graded submission (`score`, `feedback`, `status`) via PostgREST. | Revoked INSERT/UPDATE/DELETE on `submissions`; API writes through service role after enrollment/ownership checks; upload rollback on later validation failure. `backend/src/controllers/assessments.ts`, `backend/src/services/assessments.ts`. | API and RLS tamper checks pass; valid upload/signed URL flow still passes. |
| C-04 | Critical | Certificate PDF endpoint allowed any authenticated user to download another student's certificate by row ID/code. | Added owner check for students and course/batch ownership for instructors in `finishPdf()`. `backend/src/services/certificates.ts`. | API certificate IDOR checks pass; instructor A cannot download B's certificate. |
| C-05 | Critical | Any authenticated user could read every profile, including email/phone PII. | Added `can_view_profile()` scoping by self, admin, enrolled instructor/course, or owned batch. `supabase/schema.sql`, `tests/fixes/hardening.sql`. | RLS: student cannot read another student's profile; student still reads own instructor; 46/46. |
| C-06 | High | Analytics RPCs were executable by any authenticated user and accepted arbitrary caller arguments. | Revoked execute from public/anon/authenticated; API calls them with service role using the verified caller's ID. | RLS: student calls to `analytics_admin` / `analytics_instructor` are blocked; API analytics checks pass. |
| H-01 | High | `record_payment` was non-atomic; parallel payments could overcharge. Runtime enum `CASE` also produced a 500. | Row lock + atomic paid/due/status update; explicit `::payment_status` cast. `backend/src/services/payments.ts`, SQL RPC. | Concurrency: parallel payments `422,200`; ledger charged once `6000`, due `4000`; final paid/due correct. |
| H-02 | High | Students could create `lesson_progress` for unenrolled or draft lessons. | Tightened policy to `can_complete_lesson()` = published lesson + published course + enrolled student. | RLS block checks pass; normal enrolled completion still works; concurrency completion 2×200 with one progress row. |
| H-03 | High | Cross-tenant direct reads of `quiz_attempts`, `certificates`, `assignments`, and quiz-question metadata. | Instructor policies scoped to owned courses/batches; quiz-question SELECT restricted to same scope. `supabase/schema.sql`, `tests/fixes/hardening.sql`. | RLS: B cannot read A's attempts/certificates/assignments/questions; A can read own. |
| H-04 | High | Instructor could post an announcement to another instructor's course via PostgREST; course INSERT could be attributed to another instructor. | Announcement INSERT/SELECT policies now require batch/course ownership; course INSERT `WITH CHECK` requires `instructor_id = auth.uid()` for non-admin. | RLS: cross-tenant announcement and course-attribution inserts blocked; own reads still work. |
| H-05 | High | Private Storage policies allowed any instructor to read all lesson resources/videos/submissions/receipts directly. | Schema/hardening now make private-bucket direct reads admin-only; API-issued 60s signed URLs remain the browser path. | Static policy shape 8/8; API signed-URL authorization and expiry/tamper checks pass. **Runtime Supabase Storage RLS NOT TESTED.** |
| H-06 | High | Upload authorization happened after the object was written, leaving orphan files on rejected cross-tenant uploads. | Thumbnail/resource authorization moved before `putObject`; submission upload removed if later validation/DB step fails. `backend/src/controllers/content.ts`, `backend/src/controllers/assessments.ts`. | Cross-tenant upload returns 403/404 before storage; submission rollback and signed URL tests pass. |
| H-07 | High | Published-course lesson/catalog endpoints could leak draft content or allow access outside enrollment. | `getCourse`, lesson listing/viewer, resource and signed-URL paths now enforce role/enrollment/published checks; public catalog excludes drafts. | API draft/unenrolled access checks all pass; catalog raw scan has no answer keys/secrets. |
| H-08 | High | PATCH lesson with only `title` reset omitted fields because the update schema inherited create defaults. | Replaced with an explicit optional-field `lessonUpdateSchema`; PATCH only writes supplied fields. `backend/src/validation/content.ts`. | Regression check “partial lesson update preserves omitted fields” passes; seed lesson 201 restored. |
| H-09 | Medium/High | Duplicate reorder IDs could partially mutate positions; concurrent first-time completion could 500 on unique constraint. | Strict set equality validation before writes; `upsert` for progress; published-lesson progress math. `backend/src/services/content.ts`. | Concurrency: duplicate module/lesson reorder rejected 400 without mutation; completion 2×200, one row, one certificate. |
| M-01 | Medium | Malformed JSON returned 500 and oversized bodies returned 500. | Central error mapping to 400/413. `backend/src/middleware/auth.ts`. | API: malformed JSON 400; oversized body 413. |
| M-02 | Medium | Security/dependency baseline was stale (Zod 3, Next 14). | Backend Zod 4.6.7; frontend Next 16.5.1 / React 19.3.1 / ESLint 9; middleware → `proxy.ts`; new ESLint flat config. | Backend typecheck pass; frontend lint 0; production build 33 routes; `npm audit` 0. |
| M-03 | Medium | Role-matrix probe mutated a seeded lesson by sending `{}` to PATCH lesson routes. | Non-GET lesson probes now use a non-existent `NOPE` UUID. `tests/api/30-role-matrix.ts`. | Role matrix 73/73 with 0 mismatches; seed lesson 201 fields intact. |

## Remaining issues (not blocking local pre-production, but tracked)

| Severity | Issue | Why it remains | Recommended action |
|---|---|---|---|
| Medium | Seeded enrollments have stale `lessons_total`: `30`, `25`, `22` versus actual published lesson counts. API suite reports a warning. | Changing it alters seeded demo progress and certificate-eligibility behavior; left as documented data-quality issue rather than an unreviewed data rewrite. | Recalculate seeded enrollment totals from published lessons, then re-run API/cert suites. |
| Medium | Public self-registration allows choosing the `instructor` role with no approval workflow. | This is an intentional UI/product flow, not an auth bypass; a new instructor has no access to existing batches/courses or PII. | Add an approval/review step before instructors can publish courses or appear in the public catalog. |
| Medium | Rate limiting depends on `app.set("trust proxy", 1)` and the hosting platform overwriting `X-Forwarded-For`. | Cannot validate Render/Vercel proxy behavior locally. | Confirm the deployed proxy chain and that the origin is not directly reachable; load-test on staging. |
| Medium | No real Supabase Auth/GoTrue session lifecycle in the local stack. | Local stack uses `AUTH_MODE=local-jwt`; frontend has no `.env` and runs mock mode. | Run real-auth E2E on staging; verify signup, refresh, password reset, email confirmation, role changes. |
| Low | Resource/video/thumbnail uploads can leave an orphan object if a later DB step fails; only submission upload has a rollback. | Not a confidentiality issue; storage-cost/cleanup issue. | Add best-effort `removeObject` after failed `attachResource`/lesson/course update. |
| Low | Git history contains old tracked `node_modules` blobs (dependency documentation only, no secrets). | Current tree no longer tracks dependencies; history is immutable without a rewrite. | Keep current ignore rules; optionally prune history before public release. |
| Low | No full SAST/DAST/external penetration test or frontend CSP review. | Out of scope for the local black-box suite. | Add CI SAST, dependency scanning, and a production header/CSP review. |

## Explicit NOT TESTED

These were **not executed** and must not be treated as passed:

1. Real Supabase Auth / GoTrue: signup, login, refresh, logout, password reset, email confirmation, real role changes in `app_metadata`.
2. Real outbound email delivery (confirmation, reset, notifications).
3. Render cold start, Render/Vercel proxy headers, production CORS, and production rate-limit behavior.
4. Supabase Storage API runtime RLS and signed-URL behavior in the real project. The Storage policy fix is SQL/static only; local PostgREST has no `storage.objects`.
5. Real mobile devices and real browsers; UI checks are Playwright desktop/mobile viewports against the demo frontend.
6. Real payment gateway / receipt delivery (the app records payments internally; no gateway was exercised).
7. External penetration test, SAST, DAST, or exhaustive secret entropy scanning beyond the high-signal rules in `tests/security/50-secrets.sh`.
8. Production backup/restore, RTO/RPO, and observability/alerting behavior.

## Exact rerun commands

```bash
cd /home/zaidhassan/Documents/LMS

# 1. Local database + PostgREST
docker start lms-pg
sleep 3
docker start lms-rest

# 2. API (current evidence used PORT=4100 and backend/.env rate limits: 300/min)
(cd backend && PORT=4100 ./node_modules/.bin/tsx src/server.ts)

# 3. Frontend (mock/demo mode; no frontend .env)
(cd frontend && npm run build && npm run start -- -p 3001)

# 4. API / IDOR / business-rule suite
API_URL=http://localhost:4100/api/v1 node tests/security/20-api.js

# 5. Direct DB/RLS suite
node tests/security/10-rls.js

# 6. Role × endpoint matrix
API_URL=http://localhost:4100/api/v1 backend/node_modules/.bin/tsx tests/api/30-role-matrix.ts

# 7. Concurrency
API_URL=http://localhost:4100/api/v1 node tests/security/40-concurrency.js

# 8. Rate limits on a dedicated normal-limiter instance
(cd backend && setsid env PORT=4200 RATE_LIMIT_MAX=300 RATE_LIMIT_AUTH_MAX=20 \
  RATE_LIMIT_VERIFY_MAX=30 ./node_modules/.bin/tsx src/server.ts \
  >/tmp/fgl-api-4200.log 2>&1 </dev/null &)
API_URL=http://localhost:4200/api/v1 node tests/security/30-rate-limit.js
# kill :4200 after the run (fuser -k 4200/tcp, or kill the PID from ss)

# 9. UI E2E (mock frontend only)
BASE_URL=http://localhost:3001 python3 tests/e2e/mock-ui.py

# 10. Smoke
API_URL=http://localhost:4100 ./scripts/smoke-test.sh

# 11. Security evidence
./tests/security/50-secrets.sh
./tests/security/55-deps.sh
./tests/security/60-storage-policy-static.sh

# 12. Static/build checks
(cd backend && npm run typecheck)
(cd frontend && npm run lint)
git diff --check
```

If the API suite is rerun repeatedly inside one minute, restart `:4100` or raise its rate limits; the limiter is intentionally active.

## Pre-push / pre-deploy checklist

- [ ] Stage `tests/`, `scripts/smoke-test.sh`, `supabase/schema.sql`, and the frontend migration files (`frontend/proxy.ts`, `frontend/eslint.config.mjs`), including the deleted `middleware.ts`/`.eslintrc.json`.
- [ ] Confirm `backend/.env`, `frontend/.env`, `.next`, `.uploads`, and dependency directories are not staged.
- [ ] Apply `supabase/schema.sql` (or base schema + `tests/fixes/hardening.sql`) to the target Supabase project.
- [ ] Apply the private Storage policies from the hardening section to the real project and verify buckets are not public except `thumbnails`.
- [ ] Set production `AUTH_MODE=supabase`, real Supabase URL/anon/service keys, a strong JWT secret, `CORS_ORIGINS`, `FRONTEND_URL`, `API_PUBLIC_URL`, and `STORAGE_MODE=supabase`.
- [ ] Remove demo-login exposure and mock data from the production build; confirm `NEXT_PUBLIC_SHOW_DEMO_LOGINS` is unset/false.
- [ ] Run real-auth E2E, real email, Render cold-start, and Storage signed-URL tests on staging.
- [ ] Recalculate seeded enrollment totals or exclude demo seed data from production.
- [ ] Re-run `npm audit`, secret scan, API/RLS/concurrency/rate suites against staging.
- [ ] Load-test rate limits with the real proxy chain.
- [ ] Verify no `.env` or credential appears in the final diff/history.
- [ ] Do not reboot or shut down the machine as part of this QA pass.

## Top 5 residual risks

1. **Production auth/deployment is unverified.** The local stack does not run GoTrue, real email, Render cold start, or the real proxy chain.
2. **Storage RLS is static-only here.** The fix is reviewed and in schema/hardening, but `storage.objects` behavior must be tested in the real Supabase project.
3. **Seeded progress data is inconsistent.** The stale `lessons_total` values can mislead progress/certificate UX even though auth is correct.
4. **Self-service instructor registration is unapproved.** It is not a tenant breach, but it allows unvetted users to create instructor-owned content.
5. **Large framework/dependency migration plus demo-mode configuration.** Next 16/React 19 and mock-vs-real environment switching need a production build/runtime smoke test.

## Evidence index

- `tests/artifacts/api-security.json` — 162 API/IDOR/business checks
- `tests/artifacts/rls.json` — 46 direct PostgREST/RLS checks
- `tests/artifacts/role-matrix.json` / `.md` — 73-route role matrix
- `tests/artifacts/concurrency.json` — 12 concurrency/integrity checks
- `tests/artifacts/rate-limits.json` — 19 rate-limit checks
- `tests/artifacts/mock-ui.json` — 103 mock-UI checks
- `tests/artifacts/smoke.txt` — smoke output
- `tests/artifacts/secrets.txt` — history + working-tree secret scan
- `tests/artifacts/dependencies.json` / `.txt` — dependency audit
- `tests/artifacts/storage-policy-static.txt` — static Storage policy review

No reboot or shutdown was performed.
