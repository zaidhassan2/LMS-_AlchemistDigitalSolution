/**
 * Concurrency + integrity tests for the money/certificate/reorder paths.
 *
 * Run against the high-rate-limit API instance:
 *   API_URL=http://localhost:4100/api/v1 node tests/security/40-concurrency.js
 *
 * Fixtures are created through PostgREST with the service role and removed in
 * a finally block. No real seed/user data is modified.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { mint, USERS } = require("../lib/tokens");
const { call, BASE } = require("../lib/http");

const env = Object.fromEntries(
  fs.readFileSync(path.resolve(__dirname, "../../backend/.env"), "utf8")
    .split("\n").filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);
const REST = process.env.REST_URL || "http://localhost:3100";
const ANON = env.SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;

const T = {
  admin: mint(USERS.admin.id, "admin"),
  instructor: mint(USERS.instructor.id, "instructor"),
  student: mint(USERS.student.id, "student"),
};

async function rest(p, { token = SERVICE, method = "GET", body, prefer = "return=representation" } = {}) {
  const headers = { apikey: ANON, Authorization: `Bearer ${token}`, Prefer: prefer };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${REST}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* may be empty */ }
  return { status: res.status, json, text };
}

const results = [];
const details = {};
function record(name, ok, detail) {
  results.push({ name, result: ok ? "PASS" : "FAIL", detail: String(detail).slice(0, 600) });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

const id = () => crypto.randomUUID();
const statuses = (rs) => rs.map((r) => r.status);

async function main() {
  console.log(`Concurrency suite → ${BASE} (PostgREST ${REST})\n`);
  const fixtureIds = { course: id(), batch: id(), module: id(), lesson: id(), enrollment: id(), payment: id() };
  let paymentCreated = false;
  let courseCreated = false;

  try {
    // ── Atomic payment recording ─────────────────────────────────────────
    const pay = await rest("/payments", { method: "POST", body: {
      id: fixtureIds.payment,
      receipt_no: "",
      student_id: USERS.student.id,
      batch_id: "11111111-1111-4111-8111-111111111111",
      instalment_label: "QA concurrency fixture",
      amount_pkr: 10000,
      paid_pkr: 0,
      due_pkr: 10000,
      status: "pending_dues",
    }});
    if (pay.status >= 300) throw new Error(`fixture payment insert failed: ${pay.status} ${pay.text}`);
    paymentCreated = true;

    const payments = await Promise.all([
      call("POST", "/payments/record", { token: T.admin, body: { payment_id: fixtureIds.payment, amount_pkr: 6000 } }),
      call("POST", "/payments/record", { token: T.admin, body: { payment_id: fixtureIds.payment, amount_pkr: 6000 } }),
    ]);
    details.payment = payments.map((r) => ({ status: r.status, body: r.json ?? r.text.slice(0, 200) }));
    record("parallel payments: exactly one succeeds", statuses(payments).sort().join(",") === "200,422", statuses(payments).join(","));
    record("parallel payments: loser is rejected as overpayment (422)", payments.some((r) => r.status === 422 && /outstanding/i.test(JSON.stringify(r.json))), JSON.stringify(payments.find((r) => r.status !== 200)?.json ?? {}));

    const payAfter = await rest(`/payments?id=eq.${fixtureIds.payment}&select=paid_pkr,due_pkr,status`);
    const payRow = payAfter.json?.[0];
    record("parallel payments: ledger is charged once, not twice", payRow?.paid_pkr === 6000 && payRow?.due_pkr === 4000,
      JSON.stringify(payRow));

    // ── Concurrent last-lesson completion / certificate issuance ─────────
    const course = await rest("/courses", { method: "POST", body: {
      id: fixtureIds.course,
      slug: `qa-concurrency-${Date.now()}`,
      title: "QA Concurrency Fixture",
      category: "Development",
      status: "published",
      instructor_id: USERS.instructor.id,
      created_by: USERS.instructor.id,
      modules_count: 1,
    }});
    if (course.status >= 300) throw new Error(`fixture course insert failed: ${course.status} ${course.text}`);
    courseCreated = true;

    const batch = await rest("/batches", { method: "POST", body: {
      id: fixtureIds.batch, name: "QA Concurrency Batch", course_id: fixtureIds.course,
      instructor_id: USERS.instructor.id, capacity: 5,
    }});
    if (batch.status >= 300) throw new Error(`fixture batch insert failed: ${batch.status} ${batch.text}`);

    const mod = await rest("/modules", { method: "POST", body: {
      id: fixtureIds.module, course_id: fixtureIds.course, title: "QA Module", position: 1,
    }});
    if (mod.status >= 300) throw new Error(`fixture module insert failed: ${mod.status} ${mod.text}`);

    const lesson = await rest("/lessons", { method: "POST", body: {
      id: fixtureIds.lesson, module_id: fixtureIds.module, course_id: fixtureIds.course,
      lesson_number: 1, title: "QA Last Lesson", type: "video", position: 1,
      status: "published", video_source: "none",
    }});
    if (lesson.status >= 300) throw new Error(`fixture lesson insert failed: ${lesson.status} ${lesson.text}`);

    const enr = await rest("/enrollments", { method: "POST", body: {
      id: fixtureIds.enrollment, student_id: USERS.student.id,
      batch_id: fixtureIds.batch, course_id: fixtureIds.course,
      lessons_total: 1, lessons_completed: 0, progress_pct: 0, status: "active",
    }});
    if (enr.status >= 300) throw new Error(`fixture enrollment insert failed: ${enr.status} ${enr.text}`);

    const completions = await Promise.all([
      call("POST", `/progress/lessons/${fixtureIds.lesson}/complete`, { token: T.student }),
      call("POST", `/progress/lessons/${fixtureIds.lesson}/complete`, { token: T.student }),
    ]);
    details.completion = completions.map((r) => ({ status: r.status, body: r.json ?? r.text.slice(0, 200) }));
    record("parallel last-lesson completion: both requests are idempotent (200)", statuses(completions).join(",") === "200,200", statuses(completions).join(","));

    const progress = await rest(`/lesson_progress?select=id,status&student_id=eq.${USERS.student.id}&lesson_id=eq.${fixtureIds.lesson}`);
    record("parallel completion: exactly one progress row", progress.json?.length === 1 && progress.json[0].status === "completed", JSON.stringify(progress.json));

    const certs = await rest(`/certificates?select=id,certificate_id,student_id,course_id,status&student_id=eq.${USERS.student.id}&course_id=eq.${fixtureIds.course}`);
    record("parallel completion: exactly one certificate is issued", certs.json?.length === 1 && certs.json[0].status === "issued", JSON.stringify(certs.json));

    const enrAfter = await rest(`/enrollments?select=lessons_completed,lessons_total,progress_pct&id=eq.${fixtureIds.enrollment}`);
    record("parallel completion: enrollment counters are correct", enrAfter.json?.[0]?.lessons_completed === 1 && enrAfter.json?.[0]?.lessons_total === 1 && enrAfter.json?.[0]?.progress_pct === 100, JSON.stringify(enrAfter.json?.[0]));

    // ── Duplicate reorder ids must not partially mutate positions ────────
    const MERN = "0c70d854-aed0-4c8d-9744-38307e9836bf";
    const M101 = "b0000000-0000-4000-8000-000000000101";
    const M102 = "b0000000-0000-4000-8000-000000000102";
    const L202 = "b0000000-0000-4000-8000-000000000202";
    const L203 = "b0000000-0000-4000-8000-000000000203";

    const dupModules = await call("PATCH", `/courses/${MERN}/modules/reorder`, {
      token: T.instructor, body: { ordered_ids: [M101, M101, M102] },
    });
    const modulesAfter = await rest(`/modules?select=id,position&course_id=eq.${MERN}&order=position`);
    record("duplicate module reorder ids are rejected", dupModules.status === 400, `status=${dupModules.status} ${dupModules.text.slice(0, 160)}`);
    record("rejected module reorder does not mutate positions", modulesAfter.json?.map((m) => m.position).join(",") === "1,2,3", JSON.stringify(modulesAfter.json));

    const dupLessons = await call("PATCH", `/courses/${MERN}/lessons/reorder?module_id=b0000000-0000-4000-8000-000000000102`, {
      token: T.instructor, body: { ordered_ids: [L202, L202] },
    });
    const lessonsAfter = await rest(`/lessons?select=id,position&module_id=eq.b0000000-0000-4000-8000-000000000102&order=position`);
    record("duplicate lesson reorder ids are rejected", dupLessons.status === 400, `status=${dupLessons.status} ${dupLessons.text.slice(0, 160)}`);
    record("rejected lesson reorder does not mutate positions", lessonsAfter.json?.map((l) => l.position).join(",") === "1,3", JSON.stringify(lessonsAfter.json));

  } finally {
    // Remove fixture rows. Course deletion cascades batch/module/lesson/progress/cert/enrollment.
    if (courseCreated) await rest(`/courses?id=eq.${fixtureIds.course}`, { method: "DELETE", prefer: "return=minimal" });
    if (paymentCreated) await rest(`/payments?id=eq.${fixtureIds.payment}`, { method: "DELETE", prefer: "return=minimal" });
    const leftover = await rest(`/courses?select=id&id=eq.${fixtureIds.course}`);
    const payLeft = await rest(`/payments?select=id&id=eq.${fixtureIds.payment}`);
    record("fixtures cleaned up", (leftover.json?.length ?? 0) === 0 && (payLeft.json?.length ?? 0) === 0,
      `courses=${leftover.json?.length ?? "?"} payments=${payLeft.json?.length ?? "?"}`);
  }

  const failed = results.filter((r) => r.result === "FAIL").length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  fs.mkdirSync(path.resolve(__dirname, "../artifacts"), { recursive: true });
  fs.writeFileSync(path.resolve(__dirname, "../artifacts/concurrency.json"), JSON.stringify({ base: BASE, results, details }, null, 2));
  if (failed) process.exitCode = 1;
}

main().catch((e) => { console.error("FATAL", e); process.exitCode = 1; });
