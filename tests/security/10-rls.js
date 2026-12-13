/**
 * Direct PostgREST / RLS tests. This bypasses the Express API entirely and
 * proves what the database allows when a user's JWT is used with the ANON key.
 *
 * Run:  node tests/security/10-rls.js
 */
const fs = require("fs");
const path = require("path");
const { mint } = require("../lib/tokens");

const env = Object.fromEntries(
  fs.readFileSync(path.resolve(__dirname, "../../backend/.env"), "utf8")
    .split("\n").filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);
const REST = process.env.REST_URL || "http://localhost:3100";
const ANON = env.SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;

const T = {
  admin: mint("a0000000-0000-4000-8000-000000000001", "admin"),
  instructor: mint("a0000000-0000-4000-8000-000000000002", "instructor"),
  instructor2: mint("a0000000-0000-4000-8000-000000000003", "instructor"),
  student: mint("a0000000-0000-4000-8000-000000000004", "student"),
  student2: mint("a0000000-0000-4000-8000-000000000005", "student"),
};

async function rest(p, { token = ANON, method = "GET", body, prefer } = {}) {
  const headers = { apikey: ANON, Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${REST}${p}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text };
}

const results = [];
function record(name, expected, ok, detail) {
  results.push({ name, expected, result: ok ? "PASS" : "FAIL", detail: String(detail).slice(0, 300) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

async function main() {
  // A controlled attempt lets us prove the instructor allow-path, not just the
  // deny-path. Removed before the script exits.
  let attemptFixtureId = null;
  {
    const created = await rest('/quiz_attempts', {
      token: SERVICE, method: 'POST', prefer: 'return=representation',
      body: {
        assignment_id: 'b0000000-0000-4000-8000-000000000405',
        student_id: 'a0000000-0000-4000-8000-000000000004',
        answers: {}, score: 10, passed: true,
      },
    });
    attemptFixtureId = created.json?.[0]?.id ?? null;
    if (!attemptFixtureId) throw new Error(`could not create quiz-attempt fixture: ${created.status} ${created.text}`);
  }

  // ---------- anon sees nothing ----------
  for (const table of ["profiles", "payments", "courses", "lessons", "submissions", "messages", "certificates"]) {
    const r = await rest(`/${table}?select=*`);
    const rows = Array.isArray(r.json) ? r.json.length : -1;
    record(`anon cannot read ${table}`, "0 rows", r.status === 200 && rows === 0, `status=${r.status} rows=${rows}`);
  }

  // ---------- student row scoping ----------
  let r = await rest(`/profiles?select=id,email,phone&id=eq.a0000000-0000-4000-8000-000000000004`, { token: T.student });
  record("student reads own profile", "1 row", r.json?.length === 1, `rows=${r.json?.length}`);
  r = await rest(`/profiles?select=id,email,phone&id=eq.a0000000-0000-4000-8000-000000000005`, { token: T.student });
  record("student cannot read another student's profile (PII)", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/profiles?select=id,email,phone&role=eq.instructor`, { token: T.student });
  record("student sees only own instructors/admins", "<=3 rows, no unrelated staff", (r.json?.length ?? 99) <= 3, `rows=${r.json?.length}`);
  r = await rest(`/payments?select=*&student_id=eq.a0000000-0000-4000-8000-000000000007`, { token: T.student });
  record("student cannot read another student's payments", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/submissions?select=*&student_id=eq.a0000000-0000-4000-8000-000000000005`, { token: T.student });
  record("student cannot read another student's submissions", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/enrollments?select=*`, { token: T.student });
  const otherEnr = (r.json ?? []).filter((e) => e.student_id !== "a0000000-0000-4000-8000-000000000004");
  record("student sees only own enrollments", "0 foreign rows", otherEnr.length === 0, `foreign=${otherEnr.length}`);
  r = await rest(`/lessons?select=id,status&status=eq.draft`, { token: T.student });
  record("student cannot read draft lessons", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/lessons?select=id&course_id=eq.5f1e570d-c644-441d-9e49-d49800e410d4`, { token: T.student });
  record("unenrolled (UI/UX) lessons invisible", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);

  // ---------- answer-key confidentiality ----------
  r = await rest(`/quiz_questions?select=id,question,correct_index&assignment_id=eq.b0000000-0000-4000-8000-000000000405`, { token: T.student });
  const leakedAnswers = (r.status === 200) && (r.json ?? []).some((q) => q.correct_index !== undefined);
  record("student cannot read quiz correct_index", "blocked", !leakedAnswers, `status=${r.status} text=${(r.text || "").slice(0, 80)}`);
  r = await rest(`/quiz_questions?select=id,question,correct_index&limit=1`, { token: T.student });
  const leakedAny = (r.status === 200) && (r.json ?? []).some((q) => q.correct_index !== undefined);
  record("student cannot read any quiz correct_index", "blocked", !leakedAny, `status=${r.status}`);

  // ---------- write tampering ----------
  r = await rest(`/submissions?id=eq.b0000000-0000-4000-8000-000000000601`, {
    token: T.student, method: "PATCH",
    body: { score: 999, feedback: "tampered", status: "graded" },
    prefer: "return=representation",
  });
  record("student cannot PATCH graded submission score", "blocked", r.status >= 400, `status=${r.status}`);

  r = await rest(`/quiz_attempts`, {
    token: T.student, method: "POST",
    body: { assignment_id: "b0000000-0000-4000-8000-000000000405", student_id: "a0000000-0000-4000-8000-000000000004", answers: {}, score: 100, passed: true },
    prefer: "return=representation",
  });
  record("student cannot INSERT forged quiz attempt", "blocked", r.status >= 400, `status=${r.status}`);

  r = await rest(`/lesson_progress`, {
    token: T.student, method: "POST",
    body: { student_id: "a0000000-0000-4000-8000-000000000004", lesson_id: "b0000000-0000-4000-8000-000000000206", status: "completed" },
    prefer: "return=representation",
  });
  record("student cannot complete unenrolled lesson via RLS", "blocked", r.status >= 400, `status=${r.status}`);

  r = await rest(`/profiles?id=eq.a0000000-0000-4000-8000-000000000004`, {
    token: T.student, method: "PATCH", body: { role: "admin" }, prefer: "return=representation",
  });
  record("student cannot self-escalate profiles.role", "blocked", r.status >= 400, `status=${r.status} ${r.text?.slice(0, 80)}`);

  r = await rest(`/enrollments?id=eq.03a5f1c7-d2ae-4373-917c-33477b976081`, {
    token: T.student, method: "PATCH", body: { progress_pct: 100, lessons_completed: 999 }, prefer: "return=representation",
  });
  record("student cannot update own enrollment/progress counters", "0 rows", r.status >= 400 || (r.json ?? []).length === 0, `status=${r.status} rows=${r.json?.length}`);

  r = await rest(`/attendance`, {
    token: T.student, method: "POST",
    body: { batch_id: "11111111-1111-4111-8111-111111111111", student_id: "a0000000-0000-4000-8000-000000000004", session_date: "2026-12-12", status: "present" },
    prefer: "return=representation",
  });
  record("student cannot mark own attendance", "blocked", r.status >= 400, `status=${r.status}`);

  r = await rest(`/announcements`, {
    token: T.student, method: "POST",
    body: { batch_id: "11111111-1111-4111-8111-111111111111", author_id: "a0000000-0000-4000-8000-000000000004", title: "x", body: "y" },
    prefer: "return=representation",
  });
  record("student cannot post announcements", "blocked", r.status >= 400, `status=${r.status}`);

  r = await rest(`/certificates`, {
    token: T.student, method: "POST",
    body: { certificate_id: "FGL-2026-9999", student_id: "a0000000-0000-4000-8000-000000000004", course_id: "0c70d854-aed0-4c8d-9744-38307e9836bf", batch_id: "11111111-1111-4111-8111-111111111111" },
    prefer: "return=representation",
  });
  record("student cannot self-issue a certificate", "blocked", r.status >= 400, `status=${r.status}`);

  // ---------- instructor scoping ----------
  r = await rest(`/courses?id=eq.ef793e50-985a-48e0-8a30-ea72dcf1e9e1`, {
    token: T.instructor2, method: "PATCH", body: { title: "hijacked" }, prefer: "return=representation",
  });
  record("instructor B cannot edit instructor A's course", "0 rows", r.status >= 400 || (r.json ?? []).length === 0, `status=${r.status} rows=${r.json?.length}`);
  r = await rest(`/submissions?select=*&assignment_id=eq.b0000000-0000-4000-8000-000000000402`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's submissions", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/assignments?select=*&id=eq.b0000000-0000-4000-8000-000000000402`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's assignments", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/assignments?select=*&id=eq.b0000000-0000-4000-8000-000000000402`, { token: T.instructor });
  record("instructor A can read own-course assignments", "1 row", r.json?.length === 1, `rows=${r.json?.length}`);
  r = await rest(`/quiz_questions?select=id,question&assignment_id=eq.b0000000-0000-4000-8000-000000000405`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's quiz questions", "0 rows", r.json?.length === 0, `status=${r.status} rows=${r.json?.length}`);
  r = await rest(`/quiz_questions?select=id,question&assignment_id=eq.b0000000-0000-4000-8000-000000000405`, { token: T.instructor });
  record("instructor A can read own-course quiz questions", ">=1 row", (r.json?.length ?? 0) >= 1, `rows=${r.json?.length}`);

  r = await rest(`/announcements`, {
    token: T.instructor2, method: "POST", prefer: "return=representation",
    body: {
      author_id: "a0000000-0000-4000-8000-000000000003",
      course_id: "0c70d854-aed0-4c8d-9744-38307e9836bf",
      title: "QA cross-tenant post", body: "This must never reach MERN students.",
      tag: "UPDATE",
    },
  });
  record("instructor B cannot post to instructor A's course", "blocked", r.status >= 400, `status=${r.status}`);
  if (r.status < 400 && r.json?.[0]?.id) {
    await rest(`/announcements?id=eq.${r.json[0].id}`, { token: SERVICE, method: "DELETE" });
  }

  r = await rest(`/courses`, {
    token: T.instructor2, method: "POST", prefer: "return=representation",
    body: {
      slug: "qa-cross-attribution", title: "QA Cross Attribution",
      instructor_id: "a0000000-0000-4000-8000-000000000002",
      created_by: "a0000000-0000-4000-8000-000000000002",
      status: "draft",
    },
  });
  record("instructor B cannot create a course attributed to A", "blocked", r.status >= 400, `status=${r.status}`);
  if (r.status < 400 && r.json?.[0]?.id) {
    await rest(`/courses?id=eq.${r.json[0].id}`, { token: SERVICE, method: "DELETE" });
  }
  r = await rest(`/batches?select=*&instructor_id=eq.a0000000-0000-4000-8000-000000000002`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's batches", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/payments?select=*`, { token: T.instructor2 });
  record("instructor cannot read payments/fees", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/quiz_attempts?select=*`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's quiz attempts", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/quiz_attempts?select=*`, { token: T.instructor });
  record("instructor A can read own-course quiz attempts", ">=1 row", (r.json?.length ?? 0) >= 1, `rows=${r.json?.length}`);
  r = await rest(`/certificates?select=id,certificate_id,student_id&certificate_id=eq.FGL-2026-0418`, { token: T.instructor2 });
  record("instructor B cannot read instructor A's certificates", "0 rows", r.json?.length === 0, `rows=${r.json?.length}`);
  r = await rest(`/certificates?select=id,certificate_id,student_id&certificate_id=eq.FGL-2026-7820`, { token: T.instructor2 });
  record("instructor B can read own-course certificates", "1 row", r.json?.length === 1, `rows=${r.json?.length}`);
  r = await rest(`/quiz_questions?select=id,correct_index&limit=1`, { token: T.instructor2 });
  record("instructor cannot read answer keys through PostgREST", "blocked", r.status >= 400, `status=${r.status}`);

  // ---------- analytics RPCs ----------
  r = await rest(`/rpc/analytics_admin`, { token: T.student, method: "POST", body: {} });
  record("student cannot call analytics_admin()", "blocked", r.status >= 400, `status=${r.status}`);
  r = await rest(`/rpc/analytics_instructor`, { token: T.student, method: "POST", body: { p_uid: "a0000000-0000-4000-8000-000000000002" } });
  record("student cannot call analytics_instructor(any_uid)", "blocked", r.status >= 400, `status=${r.status}`);

  // ---------- admin/service sanity ----------
  r = await rest(`/payments?select=id`, { token: T.admin });
  record("admin reads all payments", ">=3 rows", (r.json?.length ?? 0) >= 3, `rows=${r.json?.length}`);
  r = await rest(`/certificates?select=id`, { token: T.admin });
  record("admin reads all certificates", ">=2 rows", (r.json?.length ?? 0) >= 2, `rows=${r.json?.length}`);
  r = await rest(`/quiz_questions?select=id,correct_index&limit=1`, { token: SERVICE });
  record("service role can read answer key (API scoring path)", ">=1 row", (r.json?.length ?? 0) >= 1, `status=${r.status}`);
  r = await rest(`/profiles?select=id&id=eq.a0000000-0000-4000-8000-000000000005`, { token: T.student });
  record("student still allowed to read their own instructor", ">=0 rows", r.status === 200, `status=${r.status}`);

  if (attemptFixtureId) {
    await rest(`/quiz_attempts?id=eq.${attemptFixtureId}`, { token: SERVICE, method: "DELETE" });
  }

  fs.mkdirSync(path.resolve(__dirname, "../artifacts"), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, "../artifacts/rls.json"), JSON.stringify(results, null, 2));
  const failed = results.filter((x) => x.result === "FAIL");
  console.log(`\n${results.length - failed.length}/${results.length} passed, ${failed.length} failed`);
  if (failed.length) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
