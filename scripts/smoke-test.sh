#!/usr/bin/env bash
# Forgeline Academy — API smoke test
# Usage:  API_URL=https://your-api.onrender.com ./scripts/smoke-test.sh
# Optional: FRONTEND_URL, and seed credentials via env (defaults = seed script).
set -u
API="${API_URL:-http://localhost:4000}"
API="${API%/}/api/v1"
PASS=0; FAIL=0
ok()   { PASS=$((PASS+1)); printf "  ✅ %s\n" "$1"; }
bad()  { FAIL=$((FAIL+1)); printf "  ❌ %s — %s\n" "$1" "$2"; }
code() { curl -s -o /tmp/smoke_body -w "%{http_code}" "$@"; }
body() { cat /tmp/smoke_body; }

echo "== Forgeline API smoke test → $API =="

# 1. Health
c=$(code "$API/health"); [ "$c" = "200" ] && ok "GET /health → 200" || bad "GET /health" "$c"

# Login helper — Supabase password grant against the project REST endpoint.
# Requires SUPABASE_URL + SUPABASE_ANON_KEY in env for real auth; falls back
# to telling you to log in manually for local mock mode.
login() { # email password -> access_token
  curl -s -X POST "$SUPABASE_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $SUPABASE_ANON_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" | python3 -c "import json,sys;print(json.load(sys.stdin).get('access_token',''))" 2>/dev/null
}

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@forgeline.test}"
INSTRUCTOR_EMAIL="${INSTRUCTOR_EMAIL:-instructor@forgeline.test}"
STUDENT_EMAIL="${STUDENT_EMAIL:-student@forgeline.test}"
SEED_PW="${SEED_PASSWORD:-ChangeMe!2026}"

# 2. Unauthenticated → 401 (does not need a Supabase project)
c=$(code "$API/auth/me"); [ "$c" = "401" ] && ok "unauth /auth/me → 401" || bad "unauth /auth/me" "$c"

# 3. Public verify — seeded certificate FGL-2026-0418 (safe fields only)
c=$(code "$API/public/verify/FGL-2026-0418")
if [ "$c" = "200" ]; then
  python3 -c "import json;d=json.load(open('/tmp/smoke_body'))['data'];assert set(d)<= {'certificate_id','certificate_code','student_name','course_title','batch_name','issue_date','grade','status','instructor_name'}, d" 2>/dev/null \
    && ok "public verify → safe fields only" || bad "public verify fields" "extra fields leaked"
else
  bad "public verify" "$c (cert may not be seeded yet)"
fi

if [ -z "${SUPABASE_URL:-}" ]; then
  echo "  ⚠️  SUPABASE_URL not set — skipping live password-grant auth tests."
else
  AT=$(login "$ADMIN_EMAIL" "$SEED_PW")
  IT=$(login "$INSTRUCTOR_EMAIL" "$SEED_PW")
  ST=$(login "$STUDENT_EMAIL" "$SEED_PW")
  [ -n "$AT" ] && ok "login admin" || bad "login admin" "no token"
  [ -n "$IT" ] && ok "login instructor" || bad "login instructor" "no token"
  [ -n "$ST" ] && ok "login student" || bad "login student" "no token"

  # 4. Student → admin route → 403
  if [ -n "$ST" ]; then
    c=$(code -X POST "$API/batches" -H "Authorization: Bearer $ST" -H "Content-Type: application/json" -d '{"name":"x","course_id":"00000000-0000-0000-0000-000000000000","start_date":"2027-01-01","end_date":"2027-03-01","schedule_summary":"x","capacity":10}')
    [ "$c" = "403" ] && ok "student POST /batches → 403" || bad "student POST /batches" "$c"
  fi
fi

echo "== $PASS passed, $FAIL failed =="
[ "$FAIL" -eq 0 ]
