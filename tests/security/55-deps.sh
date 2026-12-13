#!/usr/bin/env bash
# Capture dependency audit evidence and fail on high/critical advisories.
set -u
cd "$(dirname "$0")/../.."

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

(cd backend && npm audit --json > "$TMP/backend.json" 2>/dev/null) || true
(cd frontend && npm audit --json > "$TMP/frontend.json" 2>/dev/null) || true

node - "$TMP/backend.json" "$TMP/frontend.json" <<'JS'
const fs = require("fs");
const [backendPath, frontendPath] = process.argv.slice(2);
function summary(file) {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const v = raw.metadata?.vulnerabilities ?? {};
  return {
    info: v.info ?? 0,
    low: v.low ?? 0,
    moderate: v.moderate ?? 0,
    high: v.high ?? 0,
    critical: v.critical ?? 0,
    total: v.total ?? 0,
    dependencies: raw.metadata?.dependencies?.total ?? null,
  };
}
const out = {
  generated_at: new Date().toISOString(),
  backend: { ...summary(backendPath), package: JSON.parse(fs.readFileSync("backend/package.json", "utf8")) },
  frontend: { ...summary(frontendPath), package: JSON.parse(fs.readFileSync("frontend/package.json", "utf8")) },
};
fs.writeFileSync("tests/artifacts/dependencies.json", JSON.stringify(out, null, 2) + "\n");
for (const name of ["backend", "frontend"]) {
  const s = out[name];
  console.log(`${name}: total=${s.total} high=${s.high} critical=${s.critical} dependencies=${s.dependencies}`);
}
const failed = out.backend.high + out.backend.critical + out.frontend.high + out.frontend.critical;
process.exit(failed ? 1 : 0);
JS
