/**
 * Role × endpoint authorization matrix, generated from backend/src/routes/index.ts.
 * For every route it checks: no token, invalid token, expired token, and each role.
 * Expected: public routes never 401/403; protected routes 401 without a valid
 * token; role-guarded routes 403 for roles outside requireRole(...).
 *
 * Run against a throwaway API instance with a high rate limit:
 *   API_URL=http://localhost:4100/api/v1 npx tsx tests/api/30-role-matrix.ts
 */
import fs from "fs";
import path from "path";
import { mint } from "../lib/tokens";
import { call } from "../lib/http";

const ROUTES_FILE = path.resolve(__dirname, "../../backend/src/routes/index.ts");
const src = fs.readFileSync(ROUTES_FILE, "utf8");

type Route = { method: string; path: string; roles: string[]; isPublic: boolean };

function parseRoutes(): Route[] {
  const re = /router\.(get|post|put|patch|delete)\(\s*"([^"]+)"/g;
  const hits: Array<{ m: RegExpExecArray; index: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) hits.push({ m, index: m.index });
  return hits.map(({ m, index }, i) => {
    const end = i + 1 < hits.length ? hits[i + 1].index : src.length;
    const block = src.slice(index, end);
    const isPublic = !block.includes("requireAuth");
    const roleMatch = block.match(/requireRole\(([^)]*)\)/);
    const roles = roleMatch
      ? Array.from(roleMatch[1].matchAll(/"([^"]+)"/g)).map((x) => x[1])
      : [];
    return { method: m[1].toUpperCase(), path: m[2], roles, isPublic };
  });
}

const IDS: Record<string, string> = {
  courseId: "0c70d854-aed0-4c8d-9744-38307e9836bf",
  batchId: "11111111-1111-4111-8111-111111111111",
  lessonId: "b0000000-0000-4000-8000-000000000201",
  moduleId: "b0000000-0000-4000-8000-000000000101",
  resourceId: "b0000000-0000-4000-8000-000000000301",
  assignmentId: "b0000000-0000-4000-8000-000000000401",
  submissionId: "b0000000-0000-4000-8000-000000000601",
  conversationId: "b0000000-0000-4000-8000-000000000801",
  announcementId: "b0000000-0000-4000-8000-000000000701",
  certificateId: "FGL-2026-0418",
  id: "2f9ffd8f-995a-4964-864d-36ebd65fbec3",
  studentId: "a0000000-0000-4000-8000-000000000005",
};

const TOKENS = {
  admin: mint("a0000000-0000-4000-8000-000000000001", "admin"),
  instructor: mint("a0000000-0000-4000-8000-000000000002", "instructor"),
  student: mint("a0000000-0000-4000-8000-000000000004", "student"),
};
const INVALID = "abc.def.ghi";
const EXPIRED = mint("a0000000-0000-4000-8000-000000000004", "student", { ttl: -3600 });

// Destructive routes must not touch seeded rows while we probe authorization.
// For those, a random UUID yields 404 for allowed roles (still proves the role
// guard ran) and 403 for disallowed roles.
const NOPE = "ffffffff-ffff-4fff-8fff-ffffffffffff";
function safeFor(r: Route): Record<string, string> {
  const ids = { ...IDS };
  const p = r.path;
  // Never mutate seed data while probing authorization. PATCH/POST accepts
  // often run a handler even with an empty body; use a non-existent id so
  // allowed roles reach the guard and receive 404 instead.
  if (r.method !== "GET" && p.includes(":lessonId")) ids.lessonId = NOPE;
  if (r.method === "DELETE") {
    if (p.includes(":lessonId")) ids.lessonId = NOPE;
    if (p.includes(":moduleId")) ids.moduleId = NOPE;
    if (p.includes(":assignmentId")) ids.assignmentId = NOPE;
    if (p.includes(":resourceId")) ids.resourceId = NOPE;
    if (p.includes(":studentId")) ids.studentId = NOPE;
  }
  if (p.includes("toggle-status") || p.includes("/instructor")) ids.courseId = NOPE;
  if (p.includes("/announcements/:announcementId/read")) ids.announcementId = NOPE;
  if (p.includes("/progress/lessons/")) ids.lessonId = "b0000000-0000-4000-8000-000000000206"; // UI/UX: student not enrolled
  return ids;
}

function fill(p: string, r: Route): string {
  const ids = safeFor(r);
  return p.replace(/:([A-Za-z]+)/g, (_m, key) => ids[key] ?? NOPE);
}

async function main() {
  const routes = parseRoutes();
  const results: any[] = [];
  let failures = 0;

  for (const r of routes) {
    const p = fill(r.path, r);
    const opts = r.method === "GET" ? {} : { body: {} };
    const row: any = { method: r.method, path: r.path, roles: r.roles, public: r.isPublic, checks: {} };

    const noTok = await call(r.method, p, opts);
    row.checks.noauth = noTok.status;
    if (r.isPublic) {
      if (noTok.status === 401 || noTok.status === 403) { row.fail = `public route blocked (${noTok.status})`; failures++; }
    } else if (noTok.status !== 401) { row.fail = `no token → ${noTok.status}, expected 401`; failures++; }

    // Public routes intentionally ignore any Authorization header, so a bad
    // token must still reach the handler (not 401/403).
    const bad = await call(r.method, p, { ...opts, token: INVALID });
    row.checks.invalid = bad.status;
    if (r.isPublic ? bad.status === 401 || bad.status === 403 : bad.status !== 401) {
      row.fail = (row.fail ? row.fail + "; " : "") + `invalid token → ${bad.status}`; failures++;
    }

    const exp = await call(r.method, p, { ...opts, token: EXPIRED });
    row.checks.expired = exp.status;
    if (r.isPublic ? exp.status === 401 || exp.status === 403 : exp.status !== 401) {
      row.fail = (row.fail ? row.fail + "; " : "") + `expired token → ${exp.status}`; failures++;
    }

    for (const role of ["admin", "instructor", "student"] as const) {
      const res = await call(r.method, p, { ...opts, token: TOKENS[role] });
      row.checks[role] = res.status;
      if (!r.isPublic && r.roles.length) {
        const allowed = r.roles.includes(role);
        if (!allowed && res.status !== 403) { row.fail = (row.fail ? row.fail + "; " : "") + `${role} → ${res.status}, expected 403`; failures++; }
        if (allowed && (res.status === 401 || res.status === 403)) { row.fail = (row.fail ? row.fail + "; " : "") + `${role} allowed but → ${res.status}`; failures++; }
      } else if (!r.isPublic && (res.status === 401)) {
        row.fail = (row.fail ? row.fail + "; " : "") + `${role} → 401`; failures++;
      }
    }
    results.push(row);
  }

  fs.mkdirSync(path.resolve(__dirname, "../artifacts"), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, "../artifacts/role-matrix.json"), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));

  const md: string[] = [
    "| # | Method | Path | Intended roles | noauth | invalid | expired | admin | instructor | student | Verdict |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  results.forEach((r, i) => {
    const c = r.checks;
    md.push(`| ${i + 1} | ${r.method} | \`${r.path}\` | ${r.public ? "public" : r.roles.length ? r.roles.join(", ") : "any auth"} | ${c.noauth} | ${c.invalid} | ${c.expired} | ${c.admin} | ${c.instructor} | ${c.student} | ${r.fail ? "FAIL: " + r.fail : "PASS"} |`);
  });
  fs.writeFileSync(path.resolve(__dirname, "../artifacts/role-matrix.md"), md.join("\n") + "\n");
  console.log(md.join("\n"));
  console.log(`\n${routes.length} routes, ${failures} mismatch(es).`);
  if (failures) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
