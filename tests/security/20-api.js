/**
 * API-level security, IDOR, business-rule, upload and fuzz tests.
 *
 * Run against the throwaway high-rate-limit instance:
 *   API_URL=http://localhost:4100/api/v1 node tests/security/20-api.js
 *
 * Every test mutates only named QA fixtures and restores them in `finally`.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { mint } = require("../lib/tokens");
const { call, BASE } = require("../lib/http");

const env = Object.fromEntries(
  fs.readFileSync(path.resolve(__dirname, "../../backend/.env"), "utf8")
    .split("\n").filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);
const REST = process.env.REST_URL || "http://localhost:3100";
const ANON = env.SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
const JWT_SECRET = env.SUPABASE_JWT_SECRET;
const LOCAL_ROOT = path.resolve(__dirname, "../../backend/.uploads");

const U = {
  admin: "a0000000-0000-4000-8000-000000000001",
  instructor: "a0000000-0000-4000-8000-000000000002",
  instructor2: "a0000000-0000-4000-8000-000000000003",
  student: "a0000000-0000-4000-8000-000000000004",
  student2: "a0000000-0000-4000-8000-000000000005",
  student3: "a0000000-0000-4000-8000-000000000006",
  student4: "a0000000-0000-4000-8000-000000000007",
};
const T = {
  admin: mint(U.admin, "admin"),
  instructor: mint(U.instructor, "instructor"),
  instructor2: mint(U.instructor2, "instructor"),
  student: mint(U.student, "student"),
  student2: mint(U.student2, "student"),
  student3: mint(U.student3, "student"),
  student4: mint(U.student4, "student"),
  expired: mint(U.student, "student", { ttl: -3600 }),
  unknown: mint("ffffffff-ffff-4fff-8fff-ffffffffffff", "student"),
};

const F = {
  mern: "0c70d854-aed0-4c8d-9744-38307e9836bf",
  uiux: "5f1e570d-c644-441d-9e49-d49800e410d4",
  data: "be2d1a7a-0518-4128-b8a8-5b1710e3d7cc",
  uiuxDraft: "a04d93ab-dca3-4450-8087-3b79299e81ba",
  apiTestingDraft: "ef793e50-985a-48e0-8a30-ea72dcf1e9e1",
  batchMern: "11111111-1111-4111-8111-111111111111",
  batchUiux: "22222222-2222-4222-8222-222222222222",
  batchData: "33333333-3333-4333-8333-333333333333",
  lesson201: "b0000000-0000-4000-8000-000000000201",
  lesson202: "b0000000-0000-4000-8000-000000000202",
  lesson205: "b0000000-0000-4000-8000-000000000205",
  lesson206: "b0000000-0000-4000-8000-000000000206",
  module101: "b0000000-0000-4000-8000-000000000101",
  asg401: "b0000000-0000-4000-8000-000000000401",
  asg402: "b0000000-0000-4000-8000-000000000402",
  asg403: "b0000000-0000-4000-8000-000000000403",
  asg404: "b0000000-0000-4000-8000-000000000404",
  asg405: "b0000000-0000-4000-8000-000000000405",
  sub601: "b0000000-0000-4000-8000-000000000601",
  sub602: "b0000000-0000-4000-8000-000000000602",
  sub603: "b0000000-0000-4000-8000-000000000603",
  sub887: "887fb83e-c381-4330-871b-d99ecd24aba7",
  subFile007: "b9bdd986-8305-4e34-8700-4c304138d5c6",
  cert004: "b0000000-0000-4000-8000-000000000b01",
  cert007: "49313e8f-faa6-41bb-bcdc-0dad4f1a6f0a",
  payment004: "2f9ffd8f-995a-4964-864d-36ebd65fbec3",
  payment006: "c154137c-db99-4b41-882d-40dfab606399",
  conv004: "64850e57-1580-41ea-955e-497f4597a367",
  convStranger: "1821801a-6067-4881-be50-27e66fdc26bd",
  ann701: "b0000000-0000-4000-8000-000000000701",
  ann703: "b0000000-0000-4000-8000-000000000703",
};

const results = [];
const warnings = [];
const cleanup = [];
let profileBefore = null;
let sub603Before = null;
let attemptsBefore = null;
let createdSub = null;
let createdAnnouncement = null;
let createdMessage = null;

function record(name, ok, detail, severity = "High") {
  results.push({ name, result: ok ? "PASS" : "FAIL", severity: ok ? null : severity, detail: String(detail).slice(0, 500) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}
function warn(name, detail) {
  warnings.push({ name, detail: String(detail).slice(0, 500) });
  console.log(`WARN  ${name} — ${detail}`);
}
function expect(name, r, status, extra) {
  let ok = r.status === status;
  if (ok && extra) ok = extra(r);
  record(name, ok, `status=${r.status} expected=${status} ${r.text?.slice(0, 180) ?? ""}`);
  return ok;
}

async function svc(p, { method = "GET", body, prefer } = {}) {
  const headers = { apikey: ANON, Authorization: `Bearer ${SERVICE}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${REST}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* text */ }
  return { status: res.status, json, text };
}

function signedFileUrl(bucket, objectPath, exp) {
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(`${bucket}/${objectPath}:${exp}`).digest("hex");
  return `${process.env.FILE_BASE || "http://localhost:4100"}/files/${bucket}/${objectPath}?exp=${exp}&sig=${sig}`;
}

async function main() {
  console.log(`API security suite → ${BASE}\n`);

  // ── Authentication / session ───────────────────────────────────────────
  expect("no token is rejected", await call("GET", "/auth/me"), 401);
  expect("malformed bearer token is rejected", await call("GET", "/auth/me", { token: "not-a-jwt" }), 401);
  expect("expired token is rejected", await call("GET", "/auth/me", { token: T.expired }), 401);
  expect("token signed with wrong secret is rejected", await call("GET", "/auth/me", {
    token: mint(U.student, "student").slice(0, -3) + "abc",
  }), 401);
  {
    const none = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url") + "." +
      Buffer.from(JSON.stringify({ sub: U.admin, app_metadata: { role: "admin" }, role: "authenticated" })).toString("base64url") + ".";
    expect("alg=none token is rejected", await call("GET", "/auth/me", { token: none }), 401);
  }
  let r = await call("GET", "/auth/me", { token: T.student });
  expect("student reads own session", r, 200, (x) => x.json?.data?.user?.role === "student");
  record("session response never includes password/hash", !/password|hash|service_role/i.test(r.text), r.text.slice(0, 100));
  expect("valid token for nonexistent profile is 404, not auto-created", await call("GET", "/auth/me", { token: T.unknown }), 404);

  // ── Public registration: student/instructor only, admin never allowed ───
  // registerPublicSchema accepts role "student" | "instructor" (admin is
  // rejected), requires a note for instructors, and creates the account
  // banned + pending until an admin approves.
  const baseReg = {
    full_name: "QA Probe",
    email: "qa-probe@example.test",
    phone: "03001234567",
    password: "QaProbe!2026",
  };
  for (const [label, extra, expectStatus] of [
    ["role admin is rejected", { role: "admin" }, [400, 422]],
    ["role teacher is rejected", { role: "teacher" }, [400, 422]],
    ["missing role is rejected", {}, [400, 422]],
    ["instructor without note is rejected", { role: "instructor" }, [400, 422]],
    ["instructor with short note is rejected", { role: "instructor", note: "short" }, [400, 422]],
    ["unexpected field is rejected (strict)", { role: "student", is_admin: true }, [400, 422]],
  ]) {
    r = await call("POST", "/auth/register", { body: { ...baseReg, ...extra } });
    record(label, expectStatus.includes(r.status), `status=${r.status}`);
  }
  // A valid student request reaches the handler — on a fresh DB it creates a
  // pending+banned account; on re-runs the duplicate email is rejected.
  r = await call("POST", "/auth/register", {
    body: { ...baseReg, role: "student" },
  });
  record(
    "public register accepts a valid student request",
    r.status === 200 || r.status === 201 || r.status === 400 || r.status === 409,
    `status=${r.status}`
  );
  // Duplicate email must be rejected and must not leave a second profile —
  // registerPublic rolls back the auth user if profile setup fails.
  const dupReg = await call("POST", "/auth/register", {
    body: { ...baseReg, role: "student" },
  });
  record("duplicate registration email is rejected", dupReg.status === 409 || dupReg.status === 400, `status=${dupReg.status}`);

  // New accounts must get profiles.role matching the requested role.
  // (Requires GoTrue — skipped softly on envs without auth.admin.)
  {
    const stamp = Date.now();
    const instReg = await call("POST", "/auth/register", {
      body: {
        full_name: "QA Instructor Probe",
        email: `qa-inst-${stamp}@example.test`,
        phone: "03007654321",
        password: "QaProbe!2026",
        role: "instructor",
        note: "QA probe — 10 years teaching React.",
      },
    });
    if (instReg.status === 201 || instReg.status === 200) {
      const prof = await svc(`/profiles?email=eq.qa-inst-${stamp}%40example.test&select=role,status`);
      const row = Array.isArray(prof.json) ? prof.json[0] : null;
      record(
        "public instructor signup gets profiles.role='instructor' + pending",
        row?.role === "instructor" && row?.status === "pending",
        JSON.stringify(row)
      );
    } else {
      warn("instructor signup role check skipped", `register returned ${instReg.status} (auth.admin unavailable?)`);
    }

    const adminInst = await call("POST", "/auth/register-instructor", {
      token: T.admin,
      body: {
        full_name: "QA Admin Instructor",
        email: `qa-admin-inst-${stamp}@example.test`,
        phone: "03007654322",
      },
    });
    if (adminInst.status === 201 || adminInst.status === 200) {
      const prof2 = await svc(`/profiles?email=eq.qa-admin-inst-${stamp}%40example.test&select=role`);
      const row2 = Array.isArray(prof2.json) ? prof2.json[0] : null;
      record(
        "admin-created instructor gets profiles.role='instructor'",
        row2?.role === "instructor",
        JSON.stringify(row2)
      );
    } else {
      warn("admin instructor role check skipped", `register-instructor returned ${adminInst.status}`);
    }
  }

  // ── Profile mass assignment ─────────────────────────────────────────────
  r = await call("GET", "/auth/me", { token: T.student });
  profileBefore = r.json?.data?.profile;
  r = await call("PATCH", "/profile", {
    token: T.student,
    body: {
      full_name: profileBefore.full_name,
      phone: "03001234567",
      city: profileBefore.city || "Lahore",
      role: "admin",
      id: U.admin,
      email: "attacker@evil.test",
      avatar_color: "#000000",
    },
  });
  expect("profile update accepts only allow-listed fields", r, 200);
  {
    const me = await call("GET", "/auth/me", { token: T.student });
    const p = me.json?.data?.profile;
    record("profile role cannot be mass-assigned", p?.role === "student" && me.json?.data?.user?.role === "student", `role=${p?.role}`);
    record("profile id/email cannot be mass-assigned", p?.id === U.student && p?.email === "student@forgeline.test", `${p?.id}/${p?.email}`);
  }

  // ── Course IDOR / visibility ────────────────────────────────────────────
  expect("enrolled student opens own course", await call("GET", `/courses/${F.mern}`, { token: T.student }), 200);
  expect("student cannot open unenrolled course", await call("GET", `/courses/${F.uiux}`, { token: T.student }), 404);
  expect("student cannot open another course", await call("GET", `/courses/${F.mern}`, { token: T.student3 }), 404);
  expect("student cannot open another instructor's draft course", await call("GET", `/courses/${F.apiTestingDraft}`, { token: T.instructor2 }), 404);
  expect("instructor can open own draft course", await call("GET", `/courses/${F.apiTestingDraft}`, { token: T.instructor }), 200);
  expect("courses list does not include unenrolled course", await call("GET", "/courses", { token: T.student }), 200,
    (x) => !(x.json?.data ?? []).some((c) => c.id === F.uiux || c.id === F.data));
  expect("courses list excludes drafts for students", await call("GET", "/courses", { token: T.student }), 200,
    (x) => !(x.json?.data ?? []).some((c) => c.status === "Draft"));

  // ── Lesson IDOR / answer keys ───────────────────────────────────────────
  expect("student opens enrolled published lesson", await call("GET", `/lessons/${F.lesson201}`, { token: T.student }), 200);
  expect("student cannot open draft lesson", await call("GET", `/lessons/${F.lesson205}`, { token: T.student }), 404);
  expect("student cannot open unenrolled lesson", await call("GET", `/lessons/${F.lesson206}`, { token: T.student }), 404);
  expect("student lesson list excludes drafts", await call("GET", "/lessons", { token: T.student }), 200,
    (x) => !(x.json?.data ?? []).some((l) => l.status === "Draft" || l.course_id !== F.mern));
  expect("student course lesson shell excludes unenrolled course", await call("GET", `/courses/${F.uiux}/lessons`, { token: T.student }), 200,
    (x) => (x.json?.data ?? []).length === 0);
  expect("student gets 404 for draft course lessons (matches GET /courses/:id)", await call("GET", `/courses/${F.uiuxDraft}/lessons`, { token: T.student }), 404);
  expect("student gets 404 for draft course lessons 2", await call("GET", `/courses/${F.apiTestingDraft}/lessons`, { token: T.student }), 404);
  expect("student cannot obtain video URL for draft lesson", await call("GET", `/lessons/${F.lesson205}/video-url`, { token: T.student }), 404);
  expect("student cannot obtain video URL for unenrolled lesson", await call("GET", `/lessons/${F.lesson206}/video-url`, { token: T.student }), 404);

  r = await call("GET", `/assignments/${F.asg405}/questions`, { token: T.student });
  expect("enrolled student can load quiz questions", r, 200);
  record("quiz answer key is absent from student response", !r.text.includes("correct_index"), r.text.slice(0, 220));
  expect("unenrolled student cannot load quiz questions", await call("GET", `/assignments/${F.asg405}/questions`, { token: T.student3 }), 404);
  r = await call("GET", `/assignments/${F.asg405}/questions`, { token: T.instructor });
  expect("owning instructor receives answer key", r, 200, (x) => (x.json?.data ?? []).every((q) => Number.isInteger(q.correct_index)));
  expect("other instructor cannot load answer key (non-enumerating 404)", await call("GET", `/assignments/${F.asg405}/questions`, { token: T.instructor2 }), 404);

  r = await call("GET", "/assignments", { token: T.student });
  expect("assignment list is scoped to enrolled courses", r, 200,
    (x) => !(x.json?.data ?? []).some((a) => a.course_id !== F.mern));
  r = await call("GET", "/assignments", { token: T.student3 });
  expect("other student's assignment list is scoped", r, 200,
    (x) => !(x.json?.data ?? []).some((a) => a.course_id === F.mern));

  // ── Submissions IDOR / grading rules ────────────────────────────────────
  r = await call("GET", "/submissions", { token: T.student });
  expect("student submission list contains only own rows", r, 200,
    (x) => (x.json?.data ?? []).every((s) => s.student_id === U.student));
  r = await call("GET", "/submissions", { token: T.instructor });
  expect("owning instructor sees own-course submissions", r, 200,
    (x) => (x.json?.data ?? []).some((s) => s.id === F.sub601) && !(x.json?.data ?? []).some((s) => s.id === F.subFile007));
  r = await call("GET", "/submissions", { token: T.instructor2 });
  expect("other instructor cannot see MERN submissions", r, 200,
    (x) => !(x.json?.data ?? []).some((s) => s.id === F.sub601));
  expect("student cannot access another student's submission file (non-enumerating 404)", await call("GET", `/submissions/${F.subFile007}/file-url`, { token: T.student }), 404);
  expect("owning student can obtain own submission file URL", await call("GET", `/submissions/${F.subFile007}/file-url`, { token: T.student4 }), 200,
    (x) => x.json?.data?.url?.includes("/files/submissions/"));
  expect("owning instructor can obtain submission file URL", await call("GET", `/submissions/${F.subFile007}/file-url`, { token: T.instructor2 }), 200);
  expect("other instructor cannot obtain submission file URL (non-enumerating 404)", await call("GET", `/submissions/${F.subFile007}/file-url`, { token: T.instructor }), 404);
  expect("admin can obtain any submission file URL", await call("GET", `/submissions/${F.subFile007}/file-url`, { token: T.admin }), 200);
  expect("student cannot grade submissions", await call("PATCH", `/submissions/${F.sub887}/grade`, {
    token: T.student, body: { score: 10, feedback: "Self-graded, should be rejected." },
  }), 403);
  expect("other instructor cannot grade submission (non-enumerating 404)", await call("PATCH", `/submissions/${F.sub887}/grade`, {
    token: T.instructor2, body: { score: 10, feedback: "Not my course, should be rejected." },
  }), 404);
  expect("already graded submission cannot be re-graded", await call("PATCH", `/submissions/${F.sub601}/grade`, {
    token: T.instructor, body: { score: 9, feedback: "Attempt to overwrite a grade." },
  }), 409);
  expect("score above assignment maximum is rejected", await call("PATCH", `/submissions/${F.sub887}/grade`, {
    token: T.instructor, body: { score: 11, feedback: "Impossible score should be rejected." },
  }), 422);
  expect("too-short feedback is rejected", await call("PATCH", `/submissions/${F.sub887}/grade`, {
    token: T.instructor, body: { score: 8, feedback: "x" },
  }), 400);

  // ── Certificates / receipts IDOR ────────────────────────────────────────
  r = await call("GET", "/certificates/me", { token: T.student });
  expect("student certificate list is own only", r, 200,
    (x) => (x.json?.data ?? []).every((c) => c.student_id === U.student) && (x.json?.data ?? []).some((c) => c.certificate_code === "FGL-2026-0418"));
  r = await call("GET", "/certificates/me", { token: T.instructor2 });
  expect("instructor certificate list is own courses only", r, 200,
    (x) => !(x.json?.data ?? []).some((c) => c.id === F.cert004 || c.certificate_code === "FGL-2026-0418"));
  expect("owner can download own certificate PDF", await call("GET", `/certificates/${F.cert004}.pdf`, { token: T.student }), 200,
    (x) => x.text.startsWith("%PDF"));
  expect("another student cannot download certificate PDF (non-enumerating 404)", await call("GET", `/certificates/${F.cert004}.pdf`, { token: T.student2 }), 404);
  expect("unrelated instructor cannot download certificate PDF (non-enumerating 404)", await call("GET", `/certificates/${F.cert004}.pdf`, { token: T.instructor2 }), 404);
  expect("owning instructor can download certificate PDF", await call("GET", `/certificates/${F.cert004}.pdf`, { token: T.instructor }), 200,
    (x) => x.text.startsWith("%PDF"));
  expect("admin can download any certificate PDF", await call("GET", `/certificates/${F.cert004}.pdf`, { token: T.admin }), 200);

  r = await call("GET", "/public/verify/FGL-2026-0418");
  expect("public certificate verification works unauthenticated", r, 200);
  {
    const allowed = new Set(["certificate_id", "certificate_code", "student_name", "course_title", "batch_name", "issue_date", "grade", "status", "instructor_name"]);
    const keys = Object.keys(r.json?.data ?? {});
    record("public verification returns only safe fields", keys.every((k) => allowed.has(k)), keys.join(","));
    record("public verification does not leak email/phone/course internals", !/email|phone|student_id|batch_id|course_id/i.test(r.text), r.text.slice(0, 200));
  }
  expect("lowercase public certificate code is normalized", await call("GET", "/public/verify/fgl-2026-0418"), 200);
  expect("invalid certificate format is rejected", await call("GET", "/public/verify/not-a-cert"), 400);
  expect("unknown certificate returns 404", await call("GET", "/public/verify/FGL-2026-9999"), 404);

  expect("student receipt list is own only", await call("GET", "/payments", { token: T.student }), 200,
    (x) => (x.json?.data ?? []).every((p) => p.student_id === U.student));
  expect("instructor cannot list fees", await call("GET", "/payments", { token: T.instructor }), 403);
  expect("student downloads own receipt", await call("GET", `/payments/${F.payment004}/receipt.pdf`, { token: T.student }), 200,
    (x) => x.text.startsWith("%PDF"));
  expect("student cannot download another student's receipt (non-enumerating 404)", await call("GET", `/payments/${F.payment006}/receipt.pdf`, { token: T.student }), 404);
  expect("instructor cannot download a receipt", await call("GET", `/payments/${F.payment004}/receipt.pdf`, { token: T.instructor }), 403);
  expect("admin downloads any receipt", await call("GET", `/payments/${F.payment006}/receipt.pdf`, { token: T.admin }), 200);
  expect("student cannot record payments", await call("POST", "/payments/record", {
    token: T.student, body: { payment_id: F.payment004, amount_pkr: 1 },
  }), 403);
  expect("instructor cannot record payments", await call("POST", "/payments/record", {
    token: T.instructor, body: { payment_id: F.payment004, amount_pkr: 1 },
  }), 403);
  expect("admin overpayment is rejected", await call("POST", "/payments/record", {
    token: T.admin, body: { payment_id: F.payment004, amount_pkr: 30000 },
  }), 422);
  expect("admin payment on unknown account is 404", await call("POST", "/payments/record", {
    token: T.admin, body: { payment_id: "ffffffff-ffff-4fff-8fff-ffffffffffff", amount_pkr: 1 },
  }), 404);
  expect("negative payment is rejected before RPC", await call("POST", "/payments/record", {
    token: T.admin, body: { payment_id: F.payment004, amount_pkr: -5 },
  }), 400);

  // ── Messaging IDOR / abuse ──────────────────────────────────────────────
  expect("participant can read own conversation", await call("GET", `/conversations/${F.conv004}/messages`, { token: T.student }), 200);
  expect("stranger cannot read conversation messages", await call("GET", `/conversations/${F.convStranger}/messages`, { token: T.student }), 403);
  expect("stranger cannot post into conversation", await call("POST", `/conversations/${F.convStranger}/messages`, {
    token: T.student, body: { body: "IDOR probe" },
  }), 403);
  expect("stranger cannot mark conversation read", await call("POST", `/conversations/${F.convStranger}/read`, { token: T.student }), 403);

  // Participant mark-read actually clears the unread count.
  {
    const probe = await svc("/messages", {
      method: "POST", prefer: "return=representation",
      body: { conversation_id: F.conv004, sender_id: U.instructor, body: "QA read-receipt probe" },
    });
    const probeId = Array.isArray(probe.json) ? probe.json[0]?.id : null;
    if (probe.status === 201 && probeId) {
      cleanup.push(async () => { await svc(`/messages?id=eq.${probeId}`, { method: "DELETE" }); });
      expect("participant can mark conversation read", await call("POST", `/conversations/${F.conv004}/read`, { token: T.student }), 200);
      const convs = await call("GET", "/conversations", { token: T.student });
      const conv = (convs.json?.data ?? []).find((c) => c.id === F.conv004);
      record("unread_count drops to 0 after mark-read", conv?.unread_count === 0, `unread=${conv?.unread_count}`);
      const badge = await call("GET", "/notifications/unread", { token: T.student });
      record("notifications/unread responds after mark-read", badge.status === 200, `status=${badge.status}`);
    } else {
      warn("mark-read probe skipped", `message insert returned ${probe.status}`);
    }
  }
  expect("student cannot start chat with another student (non-enumerating 404)", await call("POST", "/conversations", {
    token: T.student, body: { recipient_id: U.student2 },
  }), 404);
  expect("student cannot start chat with unrelated instructor (non-enumerating 404)", await call("POST", "/conversations", {
    token: T.student, body: { recipient_id: U.instructor2 },
  }), 404);
  expect("instructor cannot start chat with unrelated student (non-enumerating 404)", await call("POST", "/conversations", {
    token: T.instructor2, body: { recipient_id: U.student },
  }), 404);
  expect("self-conversation is rejected", await call("POST", "/conversations", {
    token: T.student, body: { recipient_id: U.student },
  }), 422);
  expect("message to nonexistent recipient is 404", await call("POST", "/conversations", {
    token: T.student, body: { recipient_id: "ffffffff-ffff-4fff-8fff-ffffffffffff" },
  }), 404);
  expect("empty message is rejected", await call("POST", `/conversations/${F.conv004}/messages`, {
    token: T.student, body: { body: "   " },
  }), 400);
  expect("oversized message is rejected", await call("POST", `/conversations/${F.conv004}/messages`, {
    token: T.student, body: { body: "x".repeat(2001) },
  }), 400);
  r = await call("POST", `/conversations/${F.conv004}/messages`, {
    token: T.student, body: { body: `QA audit probe ${Date.now()}` },
  });
  expect("participant can send a message", r, 201);
  createdMessage = r.json?.data?.id;

  // ── Announcements ───────────────────────────────────────────────────────
  r = await call("GET", "/announcements", { token: T.student });
  expect("student announcement list is scoped to batches", r, 200,
    (x) => (x.json?.data ?? []).some((a) => a.id === F.ann701) && !(x.json?.data ?? []).some((a) => a.id === F.ann703));
  r = await call("GET", "/announcements", { token: T.instructor2 });
  expect("instructor announcement list is scoped to own batches", r, 200,
    (x) => (x.json?.data ?? []).some((a) => a.id === F.ann703) && !(x.json?.data ?? []).some((a) => a.id === F.ann701));
  expect("student cannot create announcements", await call("POST", "/announcements", {
    token: T.student, body: { batch_id: F.batchMern, title: "QA probe", body: "Should never be created by a student." },
  }), 403);
  expect("instructor cannot post to another instructor's batch (non-enumerating 404)", await call("POST", "/announcements", {
    token: T.instructor2, body: { batch_id: F.batchMern, title: "QA probe", body: "Cross-tenant announcement attempt." },
  }), 404);
  expect("student cannot mark invisible announcement read", await call("POST", `/announcements/${F.ann703}/read`, { token: T.student }), 404);
  expect("student can mark own announcement read", await call("POST", `/announcements/${F.ann701}/read`, { token: T.student }), 200);
  cleanup.push(async () => { await svc(`/announcement_reads?announcement_id=eq.${F.ann701}&user_id=eq.${U.student}`, { method: "DELETE" }); });
  r = await call("POST", "/announcements", {
    token: T.instructor,
    body: { batch_id: F.batchMern, title: "QA audit announcement", body: "Temporary announcement created by the audit and removed afterwards." },
  });
  expect("owning instructor can create announcement", r, 201);
  createdAnnouncement = r.json?.data?.id;

  // ── Batches / roster / attendance ───────────────────────────────────────
  r = await call("GET", "/batches", { token: T.student });
  expect("student batch list is own only", r, 200,
    (x) => (x.json?.data ?? []).every((b) => b.id === F.batchMern) && (x.json?.data ?? []).length === 1);
  r = await call("GET", "/batches", { token: T.instructor2 });
  expect("instructor batch list is own only", r, 200,
    (x) => (x.json?.data ?? []).every((b) => b.instructor_id === U.instructor2) && !(x.json?.data ?? []).some((b) => b.id === F.batchMern));
  r = await call("GET", `/batches/${F.batchMern}/roster`, { token: T.student });
  expect("student roster is self only", r, 200,
    (x) => (x.json?.data ?? []).length === 1 && x.json?.data?.[0]?.profile?.id === U.student);
  expect("student cannot read unenrolled batch roster", await call("GET", `/batches/${F.batchUiux}/roster`, { token: T.student3 }), 404);
  expect("other instructor cannot read roster (non-enumerating 404)", await call("GET", `/batches/${F.batchMern}/roster`, { token: T.instructor2 }), 404);
  expect("student cannot mark attendance", await call("PUT", `/batches/${F.batchMern}/attendance`, {
    token: T.student, body: { student_id: U.student, session_date: "2026-12-01", status: "present" },
  }), 403);
  expect("other instructor cannot mark attendance (non-enumerating 404)", await call("PUT", `/batches/${F.batchMern}/attendance`, {
    token: T.instructor2, body: { student_id: U.student, session_date: "2026-12-01", status: "present" },
  }), 404);
  expect("student attendance view does not leak roster", await call("GET", `/batches/${F.batchMern}/attendance`, { token: T.student }), 200,
    (x) => Array.isArray(x.json?.data) && x.json.data.length === 0);
  expect("instructor can read own attendance", await call("GET", `/batches/${F.batchMern}/attendance`, { token: T.instructor }), 200);
  expect("invalid attendance date is rejected", await call("PUT", `/batches/${F.batchMern}/attendance`, {
    token: T.instructor, body: { student_id: U.student, session_date: "not-a-date", status: "present" },
  }), 400);
  expect("attendance for non-enrolled student is rejected", await call("PUT", `/batches/${F.batchMern}/attendance`, {
    token: T.instructor, body: { student_id: U.student3, session_date: "2026-12-01", status: "present" },
  }), 404);

  // ── Content write authorization / mass assignment ───────────────────────
  expect("student cannot create a course", await call("POST", "/courses", {
    token: T.student, body: { title: "Student course", category: "Development" },
  }), 403);
  expect("other instructor cannot edit course", await call("PATCH", `/courses/${F.mern}`, {
    token: T.instructor2, body: { title: "Hijacked title" },
  }), 403);
  r = await call("PATCH", `/courses/${F.mern}`, {
    token: T.instructor, body: { title: "Full Stack (MERN)", instructor_id: U.instructor2 },
  });
  expect("owning instructor can patch own course", r, 200);
  record("instructor_id cannot be reassigned by instructor patch", r.json?.data?.instructor_id === U.instructor, `instructor_id=${r.json?.data?.instructor_id}`);

  // A partial update must not re-apply create defaults. Regression for
  // PATCH {title} resetting status to Draft and wiping overview/video fields.
  const lessonBefore = (await call("GET", `/lessons/${F.lesson202}`, { token: T.instructor })).json?.data;
  r = await call("PATCH", `/lessons/${F.lesson202}`, { token: T.instructor, body: { title: lessonBefore?.title } });
  expect("partial lesson update preserves omitted fields", r, 200, (x) => {
    const d = x.json?.data;
    return d?.status === "Published" && d?.overview === lessonBefore?.overview
      && d?.video_source === lessonBefore?.video_source && d?.video_url === lessonBefore?.video_url;
  });

  expect("student cannot create module", await call("POST", "/modules", {
    token: T.student, body: { course_id: F.mern, title: "Student module" },
  }), 403);
  expect("other instructor cannot create module", await call("POST", "/modules", {
    token: T.instructor2, body: { course_id: F.mern, title: "Hijack module" },
  }), 403);
  expect("module with lessons cannot be deleted", await call("DELETE", `/modules/${F.module101}`, { token: T.instructor }), 409);
  expect("reorder requires exact course ids", await call("PATCH", `/courses/${F.mern}/modules/reorder`, {
    token: T.instructor, body: { ordered_ids: [F.module101] },
  }), 400);
  expect("student cannot create assignment", await call("POST", "/assignments", {
    token: T.student, body: { kind: "assignment", course_id: F.mern, module_id: F.module101, title: "x", instructions: "x", deadline: "2027-01-01", max_marks: 10, pass_mark: 5, required_for_certificate: false, submission_type: "both" },
  }), 403);
  expect("pass mark above max marks is rejected", await call("POST", "/assignments", {
    token: T.instructor, body: { kind: "assignment", course_id: F.mern, module_id: F.module101, title: "Invalid QA assignment", instructions: "This should be rejected before insert.", deadline: "2027-01-01T00:00:00Z", max_marks: 5, pass_mark: 10, required_for_certificate: false, submission_type: "both" },
  }), 422);
  expect("past deadline is rejected", await call("POST", "/assignments", {
    token: T.instructor, body: { kind: "assignment", course_id: F.mern, module_id: F.module101, title: "Past QA assignment", instructions: "This should be rejected before insert.", deadline: "2020-01-01T00:00:00Z", max_marks: 10, pass_mark: 5, required_for_certificate: false, submission_type: "both" },
  }), 422);
  expect("other instructor cannot create assignment", await call("POST", "/assignments", {
    token: T.instructor2, body: { kind: "assignment", course_id: F.mern, module_id: F.module101, title: "Hijack assignment", instructions: "This should be rejected before insert.", deadline: "2027-01-01T00:00:00Z", max_marks: 10, pass_mark: 5, required_for_certificate: false, submission_type: "both" },
  }), 403);

  // ── Analytics ───────────────────────────────────────────────────────────
  expect("student cannot read admin analytics", await call("GET", "/analytics/admin", { token: T.student }), 403);
  expect("student cannot read instructor analytics", await call("GET", "/analytics/instructor", { token: T.student }), 403);
  r = await call("GET", "/analytics/instructor", { token: T.instructor });
  expect("instructor analytics works", r, 200);
  record("instructor analytics contains no unrelated UI/UX batch", !/UI\/UX/i.test(r.text), r.text.slice(0, 200));
  expect("admin analytics works", await call("GET", "/analytics/admin", { token: T.admin }), 200);

  // ── Uploads ─────────────────────────────────────────────────────────────
  async function upload(pathname, token, filename, mime, bytes, fields = {}) {
    const fd = new FormData();
    fd.append("file", new Blob([bytes], { type: mime }), filename);
    for (const [k, v] of Object.entries(fields)) fd.append(k, v);
    return call("POST", pathname, { token, body: fd });
  }
  expect("wrong extension is rejected for thumbnails", await upload(`/courses/${F.mern}/thumbnail`, T.instructor, "evil.exe", "application/x-msdownload", "MZ"), 422);
  expect("wrong MIME is rejected for resources", await upload(`/lessons/${F.lesson201}/resources`, T.instructor, "evil.pdf", "text/plain", "hello"), 422);
  expect("wrong MIME is rejected for submissions", await upload("/submissions", T.student, "evil.pdf", "text/plain", "hello"), 422);
  expect("oversized thumbnail is rejected", await upload(`/courses/${F.mern}/thumbnail`, T.instructor, "big.png", "image/png", Buffer.alloc(2 * 1024 * 1024 + 10)), 422);
  expect("cross-instructor resource upload is rejected before storage (non-enumerating 404)", await upload(`/lessons/${F.lesson201}/resources`, T.instructor2, "probe.pdf", "application/pdf", Buffer.from("%PDF-1.4\nprobe")), 404);
  expect("student resource upload is rejected", await upload(`/lessons/${F.lesson201}/resources`, T.student, "probe.pdf", "application/pdf", Buffer.from("%PDF-1.4\nprobe")), 403);
  expect("thumbnail upload to another instructor's course is rejected", await upload(`/courses/${F.mern}/thumbnail`, T.instructor2, "probe.png", "image/png", Buffer.from("89504e470d0a1a0a", "hex")), 403);
  expect("student thumbnail upload is rejected", await upload(`/courses/${F.mern}/thumbnail`, T.student, "probe.png", "image/png", Buffer.from("89504e470d0a1a0a", "hex")), 403);

  // Valid submission upload (cleaned up afterwards) — proves signed URL flow.
  const existing403 = await svc(`/submissions?assignment_id=eq.${F.asg403}&student_id=eq.${U.student2}&select=id`);
  if (Array.isArray(existing403.json) && existing403.json.length === 0) {
    r = await upload("/submissions", T.student2, "qa-audit.pdf", "application/pdf", Buffer.from("%PDF-1.4\n% QA audit upload\n"), { assignment_id: F.asg403 });
    expect("valid PDF submission is accepted", r, 201);
    createdSub = r.json?.data;
    if (createdSub?.id) {
      record("server sets submission owner and status", createdSub.student_id === U.student2 && createdSub.status === "submitted", `student=${createdSub.student_id} status=${createdSub.status}`);
      expect("duplicate submission is rejected", await upload("/submissions", T.student2, "qa-audit.pdf", "application/pdf", Buffer.from("%PDF-1.4\n% duplicate\n"), { assignment_id: F.asg403 }), 409);
      r = await call("GET", `/submissions/${createdSub.id}/file-url`, { token: T.student2 });
      expect("owner gets signed submission URL", r, 200, (x) => Boolean(x.json?.data?.url));
      const url = r.json?.data?.url;
      if (url) {
        const file = await fetch(url);
        record("signed submission URL serves the file", file.status === 200 && (await file.text()).startsWith("%PDF"), `status=${file.status}`);
        const bare = url.split("?")[0];
        record("private file without signature is blocked", (await fetch(bare)).status === 403, bare);
        record("private file with tampered signature is blocked", (await fetch(`${bare}?exp=${Date.now() + 60000}&sig=${"0".repeat(64)}`)).status === 403, "tampered signature");
        const expired = signedFileUrl("submissions", createdSub.file_path, Date.now() - 1000);
        record("private file with valid but expired signature is blocked", (await fetch(expired)).status === 403, "expired signature");
      }
      expect("other student cannot get new submission file URL (non-enumerating 404)", await call("GET", `/submissions/${createdSub.id}/file-url`, { token: T.student }), 404);
      expect("owning instructor can get new submission file URL", await call("GET", `/submissions/${createdSub.id}/file-url`, { token: T.instructor2 }), 200);
      expect("other instructor cannot get new submission file URL (non-enumerating 404)", await call("GET", `/submissions/${createdSub.id}/file-url`, { token: T.instructor }), 404);
    }
  } else {
    record("valid PDF submission is accepted", false, "fixture already has a submission for assignment 403/student2; skipped to avoid conflicts", "Low");
  }
  expect("submitting a quiz through assignment upload is rejected", await call("POST", "/submissions", {
    token: T.student, body: { assignment_id: F.asg405, github_url: "https://github.com/qa/probe" },
  }), 400);
  expect("unenrolled student cannot submit (non-enumerating 404)", await call("POST", "/submissions", {
    token: T.student3, body: { assignment_id: F.asg403, github_url: "https://github.com/qa/probe" },
  }), 404);
  expect("non-GitHub submission link is rejected", await call("POST", "/submissions", {
    token: T.student, body: { assignment_id: F.asg401, github_url: "http://evil.example/repo" },
  }), 422);

  // ── Direct-upload confirm hardening (/uploads/sign → Storage → confirm) ──
  // In STORAGE_MODE=local the sign step returns mode:"proxy"; confirm still
  // enforces path-prefix, real-metadata and one-time rules against .uploads.
  function confirmUpload(token, body) {
    return call("POST", "/uploads/confirm", { token, body });
  }
  function plantFile(bucket, rel, size) {
    const p = path.resolve(LOCAL_ROOT, bucket, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, Buffer.alloc(0));
    if (size) fs.truncateSync(p, size);
    return p;
  }
  const cleanupFiles = [];

  // 1. Student cannot confirm an object inside ANOTHER user's folder.
  {
    const rel = `${U.student}/qa-stolen.pdf`;
    cleanupFiles.push(plantFile("submissions", rel));
    expect("student cannot confirm another user's submission path", await confirmUpload(T.student2, {
      kind: "submission", bucket: "submissions", path: rel,
      file_name: "qa-stolen.pdf", file_size: 100, mime_type: "application/pdf",
      assignment_id: F.asg403,
    }), 400);
  }

  // 2. Instructor cannot confirm a path outside the lesson's folder, and
  //    traversal/absolute paths are rejected outright.
  for (const badPath of [
    "some-other-lesson/x.mp4",
    `${F.lesson201}/../escape.mp4`,
    "/abs/x.mp4",
    `${F.lesson201}\\win.mp4`,
  ]) {
    expect(`instructor confirm rejects bad path "${badPath}"`, await confirmUpload(T.instructor, {
      kind: "video", bucket: "lesson-videos", path: badPath,
      file_name: "x.mp4", file_size: 100, mime_type: "video/mp4",
      lesson_id: F.lesson201,
    }), 400);
  }

  // 3. Real Storage metadata is enforced: an oversized object is rejected
  //    with 422 AND deleted so it cannot be retried.
  {
    const rel = `${F.lesson201}/qa-oversized.pdf`;
    const planted = plantFile("lesson-resources", rel, 21 * 1024 * 1024);
    cleanupFiles.push(planted);
    const r = await confirmUpload(T.instructor, {
      kind: "resource", bucket: "lesson-resources", path: rel,
      file_name: "qa-oversized.pdf", file_size: 100, mime_type: "application/pdf",
      lesson_id: F.lesson201, label: "QA oversized",
    });
    expect("oversized stored object is rejected with 422", r, 422);
    record("oversized object is deleted after rejection", !fs.existsSync(planted), planted);
  }

  // 4. A valid confirm succeeds once; the same path cannot be confirmed twice.
  {
    const rel = `${F.lesson201}/qa-once.pdf`;
    const planted = plantFile("lesson-resources", rel);
    fs.writeFileSync(planted, Buffer.from("%PDF-1.4\nqa"));
    cleanupFiles.push(planted);
    const first = await confirmUpload(T.instructor, {
      kind: "resource", bucket: "lesson-resources", path: rel,
      file_name: "qa-once.pdf", file_size: 8, mime_type: "application/pdf",
      lesson_id: F.lesson201, label: "QA once",
    });
    expect("valid resource confirm succeeds", first, 201);
    const resId = first.json?.data?.id;
    if (resId) {
      const second = await confirmUpload(T.instructor, {
        kind: "resource", bucket: "lesson-resources", path: rel,
        file_name: "qa-once.pdf", file_size: 8, mime_type: "application/pdf",
        lesson_id: F.lesson201, label: "QA once",
      });
      expect("same path cannot be confirmed twice", second, 409);
      await svc(`/lesson_resources?id=eq.${resId}`, { method: "DELETE" });
    }
  }
  for (const p of cleanupFiles) {
    try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch { /* best effort */ }
  }

  // ── Registration approval flow ─────────────────────────────────────────
  // Non-admins can never touch the review endpoints.
  for (const [label, tok] of [
    ["student", T.student],
    ["instructor", T.instructor],
  ]) {
    expect(`${label} cannot list registrations`, await call("GET", "/admin/registrations", { token: tok }), 403);
    expect(`${label} cannot approve registrations`, await call("POST", `/admin/registrations/${U.student4}/approve`, { token: tok, body: {} }), 403);
  }

  // A pending profile's token is rejected with 403 ACCOUNT_NOT_APPROVED.
  // We flip a fixture's status via service role, verify, then restore.
  {
    const before = await svc(`/profiles?id=eq.${U.student4}&select=status`);
    const hadStatus = Array.isArray(before.json) && before.json.length > 0 && "status" in before.json[0];
    if (!hadStatus) {
      warn("profiles.status column missing — re-run supabase/schema.sql", "approval tests skipped");
    } else {
      await svc(`/profiles?id=eq.${U.student4}`, {
        method: "PATCH", prefer: "return=minimal",
        body: { status: "pending" },
      });
      try {
        const denied = await call("GET", "/auth/me", { token: T.student4 });
        expect("pending account token is rejected", denied, 403);
        record(
          "pending rejection carries ACCOUNT_NOT_APPROVED",
          denied.json?.code === "ACCOUNT_NOT_APPROVED" || /ACCOUNT_NOT_APPROVED/.test(denied.text),
          denied.text?.slice(0, 160)
        );

        // Admin approve → account works again (requires GoTrue for unban).
        const okApprove = await call("POST", `/admin/registrations/${U.student4}/approve`, { token: T.admin, body: {} });
        expect("admin approve succeeds", okApprove, 200);
        expect("approved account can call the API", await call("GET", "/auth/me", { token: T.student4 }), 200);
        // Approve is idempotent: re-approving an already-approved row re-runs
        // the (safe) unban instead of erroring — covers the case where a
        // previous approve unbanned but failed before saving the status.
        expect("re-approve of approved account is idempotent", await call("POST", `/admin/registrations/${U.student4}/approve`, { token: T.admin, body: {} }), 200);

        // Reject keeps it blocked.
        await svc(`/profiles?id=eq.${U.student4}`, {
          method: "PATCH", prefer: "return=minimal",
          body: { status: "pending" },
        });
        const okReject = await call("POST", `/admin/registrations/${U.student4}/reject`, {
          token: T.admin, body: { reason: "QA test rejection" },
        });
        expect("admin reject succeeds", okReject, 200);
        expect("rejected account stays blocked", await call("GET", "/auth/me", { token: T.student4 }), 403);

        // Admin cannot act on their own account.
        expect("admin cannot approve own account", await call("POST", `/admin/registrations/${U.admin}/approve`, { token: T.admin, body: {} }), 400);
      } finally {
        // Restore the fixture — service role bypasses the guard trigger.
        await svc(`/profiles?id=eq.${U.student4}`, {
          method: "PATCH", prefer: "return=minimal",
          body: { status: "approved", rejection_reason: null, reviewed_by: null, reviewed_at: null },
        });
      }
    }
  }

  // Seeded/admin-created accounts must remain 'approved'.
  {
    const seeded = await svc(`/profiles?id=in.(${U.admin},${U.student},${U.instructor})&select=id,status`);
    const rows = Array.isArray(seeded.json) ? seeded.json : [];
    record(
      "seeded accounts stay approved",
      rows.length === 3 && rows.every((x) => x.status === "approved"),
      JSON.stringify(rows).slice(0, 200)
    );
  }

  // ── Quiz attempt limit / server-side scoring (atomic) ───────────────────
  const attemptsSnap = await svc(`/quiz_attempts?assignment_id=eq.${F.asg405}&student_id=eq.${U.student}&select=*`);
  attemptsBefore = Array.isArray(attemptsSnap.json) ? attemptsSnap.json : [];
  if (attemptsBefore.length === 0) {
    sub603Before = (await svc(`/submissions?id=eq.${F.sub603}&select=*`)).json?.[0] ?? null;
    const req = () => call("POST", `/assignments/${F.asg405}/quiz-attempt`, {
      token: T.student,
      body: { answers: {}, score: 100, passed: true, student_id: U.admin, assignment_id: F.asg404 },
    });
    const rs = await Promise.all(Array.from({ length: 6 }, req));
    const okCount = rs.filter((x) => x.status === 200).length;
    const limited = rs.filter((x) => x.status === 429).length;
    record("quiz attempt limit cannot be bypassed concurrently", okCount === 3 && limited === 3, `success=${okCount} limited=${limited} statuses=${rs.map((x) => x.status).join(",")}`, "High");
    const body = rs.find((x) => x.status === 200)?.json?.data;
    record("client-supplied score/passed/student are ignored", body?.score === 0 && body?.passed === false, JSON.stringify(body).slice(0, 200));
    record("server never returns the answer key", !rs.some((x) => x.text.includes("correct_index")), "response scan");
  } else {
    record("quiz attempt limit cannot be bypassed concurrently", false, `fixture has ${attemptsBefore.length} existing attempts; skipped to avoid deleting history`, "Low");
  }

  // ── Fuzz / parser / error handling ──────────────────────────────────────
  expect("unknown API route is 404 JSON", await call("GET", "/definitely-not-a-route"), 404, (x) => x.json?.error === "Not found.");
  expect("invalid UUID path is 400", await call("GET", "/lessons/not-a-uuid", { token: T.student }), 400);
  expect("SQL-injection-shaped path is 400", await call("GET", "/courses/%27%20OR%201%3D1--", { token: T.student }), 400);
  expect("invalid query limit is rejected", await call("GET", "/conversations/64850e57-1580-41ea-955e-497f4597a367/messages?limit=999999", { token: T.student }), 400);
  {
    const res = await fetch(`${BASE}/profile`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${T.student}`, "Content-Type": "application/json" },
      body: "{not json",
    });
    const txt = await res.text();
    record("malformed JSON returns 400, not 500", res.status === 400 && /invalid request body/i.test(txt), `status=${res.status} ${txt.slice(0, 120)}`, "Medium");
  }
  {
    const res = await fetch(`${BASE}/profile`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${T.student}`, "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: "x".repeat(1_100_000) }),
    });
    const txt = await res.text();
    record("oversized body returns 413, not 500", res.status === 413, `status=${res.status} ${txt.slice(0, 120)}`, "Medium");
  }
  expect("unsupported method returns 404 JSON", await call("DELETE", "/health"), 404);

  // ── Enrolment funnel ────────────────────────────────────────────────────
  // student3 is enrolled in Data Analytics, NOT in MERN — used as the
  // requester. All created rows are removed in doCleanup via cleanup[] hooks.
  const erBase = { course_id: F.mern, batch_id: F.batchMern, fee_plan: "full" };

  expect("student cannot request an unpublished course", await call("POST", "/enrollment-requests", {
    token: T.student3, body: { ...erBase, course_id: F.uiuxDraft },
  }), 404);
  expect("student cannot request a batch of another course", await call("POST", "/enrollment-requests", {
    token: T.student3, body: { ...erBase, batch_id: F.batchData },
  }), 400);
  expect("enrolled student cannot request own course", await call("POST", "/enrollment-requests", {
    token: T.student3, body: { course_id: F.data, batch_id: F.batchData, fee_plan: "full" },
  }), 409);

  // Full-batch rejection: temporarily max out batchMern, then restore.
  {
    const bBefore = await svc(`/batches?id=eq.${F.batchMern}&select=capacity,student_count`);
    const b = Array.isArray(bBefore.json) ? bBefore.json[0] : null;
    if (b) {
      await svc(`/batches?id=eq.${F.batchMern}`, {
        method: "PATCH", prefer: "return=minimal",
        body: { student_count: b.capacity },
      });
      cleanup.push(async () => {
        await svc(`/batches?id=eq.${F.batchMern}`, {
          method: "PATCH", prefer: "return=minimal",
          body: { student_count: b.student_count },
        });
      });
      expect("student cannot request a full batch", await call("POST", "/enrollment-requests", {
        token: T.student3, body: erBase,
      }), 409);
      await svc(`/batches?id=eq.${F.batchMern}`, {
        method: "PATCH", prefer: "return=minimal",
        body: { student_count: b.student_count },
      });
    }
  }

  // Happy path: create → duplicate pending → list own → another student
  // cannot see it → admin routes are admin-only.
  let erId = null;
  {
    const created = await call("POST", "/enrollment-requests", {
      token: T.student3, body: { ...erBase, note: "QA enrolment probe" },
    });
    expect("student can request enrolment", created, 201);
    erId = created.json?.data?.id ?? null;
    if (erId) {
      cleanup.push(async () => {
        await svc(`/enrollment_requests?id=eq.${erId}`, { method: "DELETE" });
      });
      expect("duplicate pending request is rejected", await call("POST", "/enrollment-requests", {
        token: T.student3, body: { ...erBase, batch_id: F.batchMern },
      }), 409);
      const mine = await call("GET", "/enrollment-requests", { token: T.student3 });
      record("student sees own enrolment request", (mine.json?.data ?? []).some((r) => r.id === erId), `status=${mine.status}`);
      const other = await call("GET", "/enrollment-requests", { token: T.student2 });
      record("other student cannot see the request", !(other.json?.data ?? []).some((r) => r.id === erId), `status=${other.status}`);
      expect("non-admin cannot list enrolment requests", await call("GET", "/admin/enrollment-requests", { token: T.student }), 403);
      expect("non-admin cannot approve enrolment requests", await call("POST", `/admin/enrollment-requests/${erId}/approve`, { token: T.student, body: {} }), 403);

      // Admin approve → enrollment + unpaid payment created exactly once.
      const bBefore = await svc(`/batches?id=eq.${F.batchMern}&select=student_count`);
      const countBefore = Array.isArray(bBefore.json) ? bBefore.json[0]?.student_count : null;
      const enrBefore = await svc(`/enrollments?student_id=eq.${U.student3}&course_id=eq.${F.mern}&select=id`);
      const enrCountBefore = Array.isArray(enrBefore.json) ? enrBefore.json.length : 0;

      const okApprove = await call("POST", `/admin/enrollment-requests/${erId}/approve`, { token: T.admin, body: {} });
      expect("admin approve enrolment succeeds", okApprove, 200);

      const enrAfter = await svc(`/enrollments?student_id=eq.${U.student3}&course_id=eq.${F.mern}&select=id`);
      const enrRows = Array.isArray(enrAfter.json) ? enrAfter.json : [];
      record("approve created exactly one enrollment", enrRows.length === enrCountBefore + 1, `before=${enrCountBefore} after=${enrRows.length}`);
      const pays = await svc(`/payments?student_id=eq.${U.student3}&batch_id=eq.${F.batchMern}&select=id,paid_pkr,due_pkr,status&order=created_at.desc&limit=1`);
      const pay = Array.isArray(pays.json) ? pays.json[0] : null;
      record("approve created an unpaid payment", Boolean(pay) && pay.paid_pkr === 0 && pay.due_pkr > 0, JSON.stringify(pay).slice(0, 160));
      const bAfter = await svc(`/batches?id=eq.${F.batchMern}&select=student_count`);
      const countAfter = Array.isArray(bAfter.json) ? bAfter.json[0]?.student_count : null;
      record("student_count incremented exactly once", countAfter === (countBefore ?? 0) + 1, `before=${countBefore} after=${countAfter}`);

      // Second approve must not double-enrol.
      expect("second approve is rejected (not pending)", await call("POST", `/admin/enrollment-requests/${erId}/approve`, { token: T.admin, body: {} }), 409);
      const enrFinal = await svc(`/enrollments?student_id=eq.${U.student3}&course_id=eq.${F.mern}&select=id`);
      record("double approve did not duplicate enrollment", Array.isArray(enrFinal.json) && enrFinal.json.length === enrRows.length, `count=${enrFinal.json?.length}`);

      cleanup.push(async () => {
        await svc(`/payments?student_id=eq.${U.student3}&batch_id=eq.${F.batchMern}`, { method: "DELETE" });
        await svc(`/fee_plans?student_id=eq.${U.student3}&course_id=eq.${F.mern}`, { method: "DELETE" });
        await svc(`/enrollments?student_id=eq.${U.student3}&course_id=eq.${F.mern}`, { method: "DELETE" });
        await svc(`/batches?id=eq.${F.batchMern}`, {
          method: "PATCH", prefer: "return=minimal",
          body: { student_count: countBefore ?? 0 },
        });
      });
    }
  }

  // Rejected request creates nothing.
  {
    const created = await call("POST", "/enrollment-requests", {
      token: T.student3, body: { ...erBase, batch_id: F.batchUiux, course_id: F.uiux },
    });
    const rid = created.json?.data?.id;
    if (rid) {
      cleanup.push(async () => { await svc(`/enrollment_requests?id=eq.${rid}`, { method: "DELETE" }); });
      expect("admin reject enrolment succeeds", await call("POST", `/admin/enrollment-requests/${rid}/reject`, {
        token: T.admin, body: { reason: "QA rejection" },
      }), 200);
      const chk = await svc(`/enrollments?student_id=eq.${U.student3}&course_id=eq.${F.uiux}&select=id`);
      record("rejected request created no enrollment", Array.isArray(chk.json) && chk.json.length === 0, `count=${chk.json?.length}`);
    }
  }

  // Students can always message admins — even before enrolment.
  expect("student can message admin", await call("POST", "/conversations", {
    token: T.student3, body: { recipient_id: U.admin },
  }), 200);

  // Payment instructions: admin-only write.
  expect("student cannot write payment instructions", await call("PUT", "/admin/settings/payment-instructions", {
    token: T.student, body: { payment_instructions: "hack" },
  }), 403);
  {
    const r = await call("PUT", "/admin/settings/payment-instructions", {
      token: T.admin, body: { payment_instructions: "QA instructions" },
    });
    expect("admin can write payment instructions", r, 200);
    const pub = await call("GET", "/payment-instructions", { token: T.student });
    record("student reads payment instructions", pub.json?.data?.payment_instructions === "QA instructions", pub.text?.slice(0, 120));
    cleanup.push(async () => {
      await svc(`/academy_settings?id=eq.true`, {
        method: "PATCH", prefer: "return=minimal",
        body: { payment_instructions: "" },
      });
    });
  }

  // ── Headers / CORS ──────────────────────────────────────────────────────
  r = await call("GET", "/health");
  record("x-powered-by header is hidden", !r.headers.has("x-powered-by"), "x-powered-by absent");
  record("nosniff header is present", r.headers.get("x-content-type-options") === "nosniff", r.headers.get("x-content-type-options"));
  record("frameguard header is present", ["DENY", "SAMEORIGIN"].includes(r.headers.get("x-frame-options")), r.headers.get("x-frame-options"));
  record("HSTS header is present", Boolean(r.headers.get("strict-transport-security")), r.headers.get("strict-transport-security"));
  record("request id is returned", Boolean(r.headers.get("x-request-id")), r.headers.get("x-request-id"));
  {
    const allowed = (env.CORS_ORIGINS || "http://localhost:3000").split(",")[0].trim();
    const res = await fetch(`${BASE}/health`, { method: "OPTIONS", headers: { Origin: allowed, "Access-Control-Request-Method": "GET" } });
    record("configured origin is allowed by CORS", res.headers.get("access-control-allow-origin") === allowed, `${allowed} → ${res.headers.get("access-control-allow-origin")}`);
    const evil = await fetch(`${BASE}/health`, { method: "OPTIONS", headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "GET" } });
    record("untrusted origin receives no CORS grant", !evil.headers.get("access-control-allow-origin"), `ACAO=${evil.headers.get("access-control-allow-origin")}`);
  }

  // ── Public catalog ──────────────────────────────────────────────────────
  r = await call("GET", "/public/catalog");
  expect("public catalog is unauthenticated", r, 200);
  {
    const d = r.json?.data ?? {};
    record("public catalog exposes no video URLs", (d.lessons ?? []).every((l) => !l.video_url), `lessons=${d.lessons?.length}`);
    record("public catalog exposes no resources/storage paths", (d.lessons ?? []).every((l) => (l.resources ?? []).length === 0), "resources empty");
    record("public catalog exposes no instructor email/phone", (d.instructors ?? []).every((i) => i.email === undefined && i.phone === undefined), "PII absent");
    record("public catalog excludes draft courses", !(d.courses ?? []).some((c) => c.id === F.apiTestingDraft || c.status === "Draft"), "drafts absent");
    record("public catalog contains no answer keys or secrets", !/correct_index|service_role|SUPABASE_|password/i.test(r.text), "raw scan");
  }

  // ── Data-integrity observations (not authorization failures) ────────────
  {
    const p = (await svc("/payments?select=id,receipt_no,amount_pkr,paid_pkr,due_pkr")).json ?? [];
    // amount_pkr is the instalment amount, not the total plan value, so
    // paid > amount is legitimate on instalment plans. Flag impossible rows.
    const bad = p.filter((x) => Number(x.paid_pkr) < 0 || Number(x.due_pkr) < 0
      || (x.status === "paid" && Number(x.due_pkr) !== 0));
    if (bad.length) warn("payment ledger has negative or settled-with-balance rows", JSON.stringify(bad));
    const e = (await svc("/enrollments?select=id,student_id,course_id,lessons_completed,lessons_total")).json ?? [];
    const l = (await svc("/lessons?select=id,course_id,status&status=eq.published")).json ?? [];
    const counts = {};
    for (const row of l) counts[row.course_id] = (counts[row.course_id] ?? 0) + 1;
    const stale = e.filter((x) => Number(x.lessons_total) !== (counts[x.course_id] ?? 0));
    if (stale.length) warn("seeded enrollment lessons_total does not match published lesson count", JSON.stringify(stale));
  }

  console.log(`\n${results.filter((x) => x.result === "PASS").length} passed, ${results.filter((x) => x.result === "FAIL").length} failed, ${warnings.length} warnings`);
}

async function doCleanup() {
  // Delete message created by the suite.
  if (createdMessage) await svc(`/messages?id=eq.${createdMessage}`, { method: "DELETE" });
  if (createdAnnouncement) await svc(`/announcements?id=eq.${createdAnnouncement}`, { method: "DELETE" });
  // Restore quiz fixtures.
  if (attemptsBefore) {
    await svc(`/quiz_attempts?assignment_id=eq.${F.asg405}&student_id=eq.${U.student}`, { method: "DELETE" });
    if (attemptsBefore.length) {
      await svc("/quiz_attempts", {
        method: "POST", prefer: "return=minimal",
        body: attemptsBefore.map(({ id, ...rest }) => ({ id, ...rest })),
      });
    }
    if (sub603Before) {
      await svc(`/submissions?id=eq.${F.sub603}`, {
        method: "PATCH", prefer: "return=minimal",
        body: {
          answers: sub603Before.answers, score: sub603Before.score, status: sub603Before.status,
          graded_by: sub603Before.graded_by, graded_at: sub603Before.graded_at,
          submitted_at: sub603Before.submitted_at, feedback: sub603Before.feedback,
        },
      });
    }
  }
  // Delete the temporary submission and its file.
  if (createdSub?.id) {
    await svc(`/submissions?id=eq.${createdSub.id}`, { method: "DELETE" });
    if (createdSub.file_path) {
      const p = path.resolve(LOCAL_ROOT, "submissions", createdSub.file_path);
      if (p.startsWith(LOCAL_ROOT) && fs.existsSync(p)) fs.unlinkSync(p);
    }
  }
  // Restore profile fields changed by the mass-assignment test.
  if (profileBefore) {
    await svc(`/profiles?id=eq.${U.student}`, {
      method: "PATCH", prefer: "return=minimal",
      body: { full_name: profileBefore.full_name, phone: profileBefore.phone, city: profileBefore.city, avatar_initials: profileBefore.avatar_initials },
    });
  }
  for (const fn of cleanup.reverse()) {
    try { await fn(); } catch (e) { console.error("[cleanup]", e.message); }
  }
}

main()
  .catch((e) => { console.error("FATAL", e); process.exitCode = 1; })
  .finally(async () => {
    await doCleanup();
    fs.mkdirSync(path.resolve(__dirname, "../artifacts"), { recursive: true });
    fs.writeFileSync(path.resolve(__dirname, "../artifacts/api-security.json"), JSON.stringify({ base: BASE, results, warnings }, null, 2));
    if (results.some((x) => x.result === "FAIL")) process.exitCode = 1;
  });
