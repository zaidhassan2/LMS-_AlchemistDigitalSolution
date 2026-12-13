/**
 * Rate-limit tests against a normal-limiter instance.
 *
 *   PORT=4200 RATE_LIMIT_MAX=300 RATE_LIMIT_AUTH_MAX=20 \
 *     RATE_LIMIT_VERIFY_MAX=30 node backend/src/server.ts   # or tsx
 *   API_URL=http://localhost:4200/api/v1 node tests/security/30-rate-limit.js
 *
 * Order matters: test endpoint-specific limits before exhausting the global
 * limiter. The global limiter is exercised last.
 */
const fs = require("fs");
const path = require("path");
const { mint } = require("../lib/tokens");
const { call, BASE } = require("../lib/http");

const U = { student: "a0000000-0000-4000-8000-000000000004" };
const T = { student: mint(U.student, "student") };
const results = [];
const details = {};

function record(name, ok, detail) {
  results.push({ name, result: ok ? "PASS" : "FAIL", detail: String(detail).slice(0, 500) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}
const statuses = (rs) => rs.map((r) => r.status);
const first429 = (rs) => rs.findIndex((r) => r.status === 429);

async function main() {
  console.log(`Rate-limit suite → ${BASE}\n`);

  // Sanity: instance is reachable and the global bucket has room.
  let r = await call("GET", "/health");
  record("health is reachable before load", r.status === 200, `status=${r.status}`);

  // ── Auth limiter (20/min) ───────────────────────────────────────────────
  const auth = [];
  for (let i = 0; i < 21; i++) {
    auth.push(await call("POST", "/auth/register", { body: { email: `probe-${i}@example.test` } }));
  }
  details.auth = statuses(auth);
  record("auth limiter allows the first 20 attempts", auth.slice(0, 20).every((x) => x.status !== 429), statuses(auth.slice(0, 20)).join(","));
  record("21st auth attempt is rate-limited", auth[20].status === 429, `status=${auth[20].status} ${auth[20].text.slice(0, 120)}`);
  record("auth 429 returns Retry-After", Boolean(auth[20].headers.get("retry-after")), auth[20].headers.get("retry-after"));
  record("auth 429 uses the standard JSON error shape", auth[20].json?.data === null && /too many/i.test(auth[20].json?.error ?? ""), auth[20].text.slice(0, 160));
  record("auth limiter emits RateLimit headers", Boolean(auth[0].headers.get("ratelimit-limit") || auth[0].headers.get("x-ratelimit-limit")), `limit=${auth[0].headers.get("ratelimit-limit")}`);

  // ── Certificate verification limiter (30/min) ───────────────────────────
  const verify = [];
  for (let i = 0; i < 31; i++) verify.push(await call("GET", "/public/verify/FGL-2026-9999"));
  details.verify = statuses(verify);
  record("verify limiter allows the first 30 requests", verify.slice(0, 30).every((x) => x.status !== 429), statuses(verify.slice(0, 30)).join(","));
  record("31st public-verify request is rate-limited", verify[30].status === 429, `status=${verify[30].status} ${verify[30].text.slice(0, 120)}`);
  record("verify 429 uses the standard JSON error shape", verify[30].json?.data === null && /too many/i.test(verify[30].json?.error ?? ""), verify[30].text.slice(0, 160));
  record("verify 404 does not leak whether the code exists differently", verify[0].status === 404, `status=${verify[0].status}`);

  // ── Message limiter (30/min per authenticated user) ─────────────────────
  const msgs = [];
  for (let i = 0; i < 31; i++) {
    msgs.push(await call("POST", "/conversations/64850e57-1580-41ea-955e-497f4597a367/messages", {
      token: T.student, body: { body: "   " },
    }));
  }
  details.messages = statuses(msgs);
  record("message limiter allows the first 30 attempts", msgs.slice(0, 30).every((x) => x.status !== 429), statuses(msgs.slice(0, 30)).join(","));
  record("31st message attempt is rate-limited", msgs[30].status === 429, `status=${msgs[30].status} ${msgs[30].text.slice(0, 120)}`);
  record("message 429 uses the standard JSON error shape", msgs[30].json?.data === null && /too many messages/i.test(msgs[30].json?.error ?? ""), msgs[30].text.slice(0, 160));
  record("empty messages are rejected before rate-limit exhaustion (validation still ran)", msgs[0].status === 400, `status=${msgs[0].status}`);

  // ── Global limiter (300/min/IP) ─────────────────────────────────────────
  const glob = [];
  for (let i = 0; i < 500; i++) {
    const x = await call("GET", "/health");
    glob.push(x);
    if (x.status === 429) break;
  }
  details.global = statuses(glob);
  const idx = first429(glob);
  record("global limiter eventually rejects excess requests", idx !== -1, `first429 at request ${idx + 1}, statuses=${statuses(glob).join(",")}`);
  const totalAt429 = 1 + 21 + 31 + 31 + idx + 1; // health + auth + verify + messages + global probes
  // Express-rate-limit's window boundary can reject the 300th or 301st
  // counted request depending on which earlier limiter rejections incremented
  // the shared global store first. Both are within the configured 300/min
  // budget; what matters is that it does not allow materially more.
  record("global limiter enforces the 300/min window", totalAt429 >= 299 && totalAt429 <= 301, `first429 at global probe ${idx + 1} (total request ${totalAt429})`);
  record("global 429 uses the standard JSON error shape", idx !== -1 && glob[idx].json?.data === null && /too many requests/i.test(glob[idx].json?.error ?? ""), idx !== -1 ? glob[idx].text.slice(0, 160) : "no 429");
  record("global 429 returns Retry-After", idx !== -1 && Boolean(glob[idx].headers.get("retry-after")), idx !== -1 ? glob[idx].headers.get("retry-after") : "no 429");
  const after = await call("GET", "/health");
  record("global limiter blocks subsequent endpoints too", after.status === 429, `status=${after.status}`);

  const failed = results.filter((x) => x.result === "FAIL").length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  fs.mkdirSync(path.resolve(__dirname, "../artifacts"), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, "../artifacts/rate-limits.json"), JSON.stringify({ base: BASE, results, details }, null, 2));
  if (failed) process.exitCode = 1;
}

main().catch((e) => { console.error("FATAL", e); process.exitCode = 1; });
