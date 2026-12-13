#!/usr/bin/env bash
# Static regression check for the private-bucket Storage policies.
#
# This does NOT execute storage.objects RLS: the local QA stack has PostgREST
# but no Supabase Storage API. It guards the reviewed SQL shape so a future
# edit cannot silently re-introduce broad instructor read policies.
set -eu
cd "$(dirname "$0")/../.."

schema=supabase/schema.sql
hardening=tests/fixes/hardening.sql
fail=0

check() {
  local label=$1 needle=$2
  if grep -Fq "$needle" "$schema"; then
    echo "PASS  $label"
  else
    echo "FAIL  $label — missing: $needle"
    fail=$((fail + 1))
  fi
}

echo "== private Storage read policies (static review) =="
check "lesson-videos direct reads are admin-only" "bucket_id = 'lesson-videos' and public.is_admin()"
check "lesson-resources direct reads are admin-only" "bucket_id = 'lesson-resources' and public.is_admin()"
check "submissions direct reads are admin-only" "bucket_id = 'submissions' and public.is_admin()"
check "receipts/certificates direct reads are admin-only" "bucket_id = 'receipts-certificates' and public.is_admin()"

# The production hardening file must carry the same policy changes behind its
# storage-schema guard (local PostgREST does not have storage.objects).
for needle in \
  "create policy lesson_videos_read" \
  "create policy lesson_resources_read" \
  "create policy submissions_read" \
  "create policy receipts_read"; do
  if grep -Fq "$needle" "$hardening"; then
    echo "PASS  hardening carries: $needle"
  else
    echo "FAIL  hardening missing: $needle"
    fail=$((fail + 1))
  fi
done

if [ "$fail" -eq 0 ]; then
  echo "== result: static policy shape OK (runtime Storage RLS NOT TESTED locally) =="
else
  echo "== result: $fail static check(s) failed =="
fi
exit "$fail"
