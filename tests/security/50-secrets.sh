#!/usr/bin/env bash
# Scan every git revision plus the working tree for high-signal credentials.
# Local ignored .env files are intentionally excluded: they are not shipped and
# are created by the operator. Dependency documentation is excluded because it
# contains well-known placeholder tokens (e.g. the jwt.io example JWT).
set -u
cd "$(dirname "$0")/../.."

PAT='(-----BEGIN [A-Z ]*PRIVATE KEY-----|AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|sk-(live|proj|test)-[A-Za-z0-9_-]{16,}|xox[baprs]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|eyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,})'
EXCLUDES=(
  ':(exclude)backend/node_modules'
  ':(exclude)frontend/node_modules'
  ':(exclude)frontend/.next'
  ':(exclude)**/package-lock.json'
  ':(exclude)**/*.min.js'
  ':(exclude)**/.env'
)

hits=0
history_hits=0
tree_hits=0

echo "== secret scan: git history =="
for commit in $(git rev-list --all); do
  out=$(git grep -I -n -E "$PAT" "$commit" -- . "${EXCLUDES[@]}" 2>/dev/null || true)
  if [ -n "$out" ]; then
    printf '%s\n' "$out"
    history_hits=$((history_hits + 1))
  fi
done
[ "$history_hits" -eq 0 ] && echo "  no credentials in history"

echo "== secret scan: working tree =="
tree=$(grep -RInE \
  --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=.next \
  --exclude='package-lock.json' --exclude='.env' --exclude='*.min.js' \
  "$PAT" . 2>/dev/null || true)
if [ -n "$tree" ]; then
  printf '%s\n' "$tree"
  tree_hits=$(printf '%s\n' "$tree" | wc -l)
else
  echo "  no credentials in working tree"
fi

hits=$((history_hits + tree_hits))
echo "== result: $hits credential match(es) =="
[ "$hits" -eq 0 ]
