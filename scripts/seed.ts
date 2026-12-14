// Forgeline Academy — database seed.
// Creates real Supabase Auth users (email-confirmed) + the full demo catalog.
//
// Usage:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SEED_PASSWORD=... \
//     npx tsx scripts/seed.ts
//
// Requires: npm i -D tsx @supabase/supabase-js  (or run from /backend where
// supabase-js is already a dependency: node --experimental-strip-types)

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
// SEED_PASSWORD must come from the environment — never hard-code or default.
const password = process.env.SEED_PASSWORD;
const force = process.argv.includes("--force");

if (process.env.NODE_ENV === "production" && !force) {
  console.error(
    "Refusing to seed: NODE_ENV=production. Re-run with --force if you " +
      "really intend to write seed data to the production database."
  );
  process.exit(1);
}

if (!url || !serviceKey) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
if (!password) {
  console.error("Missing SEED_PASSWORD — set it in the environment.");
  process.exit(1);
}

const sb = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DAY = 24 * 60 * 60 * 1000;
const d = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);
const ts = (offsetDays: number, hour = 19) =>
  new Date(Date.now() + offsetDays * DAY).toISOString();

async function ensureUser(email: string, fullName: string, role: "admin" | "instructor" | "student") {
  // Look up existing auth user first so re-runs are idempotent.
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email === email);
  if (existing) return existing.id;

  const { data, error } = await sb.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { role },
  });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  return data.user!.id;
}

async function main() {
  console.log("Seeding Forgeline Academy…");

  // ---- Auth users -----------------------------------------------------------
  const adminId = await ensureUser("admin@forgeline.test", "Bilal Ahmed", "admin");
  const instructor1 = await ensureUser("instructor@forgeline.test", "Ayesha Tariq", "instructor");
  const instructor2 = await ensureUser("fatima.nazir@forgeline.test", "Fatima Nazir", "instructor");
  const student1 = await ensureUser("student@forgeline.test", "Hamza Rauf", "student");
  const student2 = await ensureUser("mahnoor.khalid@forgeline.test", "Mahnoor Khalid", "student");
  const student3 = await ensureUser("usman.ali@forgeline.test", "Usman Ali", "student");
  const student4 = await ensureUser("hira.shah@forgeline.test", "Hira Shah", "student");
  const student5 = await ensureUser("awais.khan@forgeline.test", "Awais Khan", "student");
  const student6 = await ensureUser("sana.iqbal@forgeline.test", "Sana Iqbal", "student");
  const student7 = await ensureUser("bilal.hussain@forgeline.test", "Bilal Hussain", "student");
  const student8 = await ensureUser("zara.ahmed@forgeline.test", "Zara Ahmed", "student");
  console.log("users ready");

  // ---- Profiles -------------------------------------------------------------
  const profiles = [
    { id: adminId, full_name: "Bilal Ahmed", email: "admin@forgeline.test", phone: "+92 300 9000111", role: "admin", avatar_initials: "BA", avatar_color: "#0E0E10", city: "Lahore", joined_at: d(-120) },
    { id: instructor1, full_name: "Ayesha Tariq", email: "instructor@forgeline.test", phone: "+92 300 9000222", role: "instructor", avatar_initials: "AT", avatar_color: "#2F5BFF", city: "Lahore", joined_at: d(-300) },
    { id: instructor2, full_name: "Fatima Nazir", email: "fatima.nazir@forgeline.test", phone: "+92 300 9000333", role: "instructor", avatar_initials: "FN", avatar_color: "#E0435E", city: "Islamabad", joined_at: d(-200) },
    { id: student1, full_name: "Hamza Rauf", email: "student@forgeline.test", phone: "+92 300 4189201", role: "student", avatar_initials: "HR", avatar_color: "#2F5BFF", city: "Lahore", joined_at: d(-90) },
    { id: student2, full_name: "Mahnoor Khalid", email: "mahnoor.khalid@forgeline.test", phone: "+92 301 5550101", role: "student", avatar_initials: "MK", avatar_color: "#63CFF2", city: "Lahore", joined_at: d(-85) },
    { id: student3, full_name: "Usman Ali", email: "usman.ali@forgeline.test", phone: "+92 302 5550202", role: "student", avatar_initials: "UA", avatar_color: "#C99A00", city: "Faisalabad", joined_at: d(-80) },
    { id: student4, full_name: "Hira Shah", email: "hira.shah@forgeline.test", phone: "+92 303 5550303", role: "student", avatar_initials: "HS", avatar_color: "#1F9D55", city: "Lahore", joined_at: d(-75) },
    { id: student5, full_name: "Awais Khan", email: "awais.khan@forgeline.test", phone: "+92 304 5550404", role: "student", avatar_initials: "AK", avatar_color: "#E0435E", city: "Lahore", joined_at: d(-70) },
    { id: student6, full_name: "Sana Iqbal", email: "sana.iqbal@forgeline.test", phone: "+92 305 5550505", role: "student", avatar_initials: "SI", avatar_color: "#63CFF2", city: "Rawalpindi", joined_at: d(-65) },
    { id: student7, full_name: "Bilal Hussain", email: "bilal.hussain@forgeline.test", phone: "+92 306 5550606", role: "student", avatar_initials: "BH", avatar_color: "#C99A00", city: "Multan", joined_at: d(-60) },
    { id: student8, full_name: "Zara Ahmed", email: "zara.ahmed@forgeline.test", phone: "+92 307 5550707", role: "student", avatar_initials: "ZA", avatar_color: "#1F9D55", city: "Karachi", joined_at: d(-55) },
  ];
  const { error: pErr } = await sb.from("profiles").upsert(profiles, { onConflict: "id" });
  if (pErr) throw new Error(`profiles: ${pErr.message}`);
  console.log("profiles ready");

  // ---- Courses ---------------------------------------------------------------
  const courses = [
    { slug: "mern-stack", title: "Full Stack (MERN)", category: "Development", tag: "Most enrolled", description: "Build production-grade apps with MongoDB, Express, React and Node.js.", duration_label: "24 weeks", modules_count: 0, projects_count: 6, fee_pkr: 45000, instalments_count: 3, next_batch_date: "05 Jan 2027", seats_left: 6, status: "published", instructor_id: instructor1, created_by: adminId, illustration: "code-blocks", topics: ["JavaScript", "React", "Node.js", "MongoDB"], schedule_summary: "Mon/Wed/Fri · 7:00 PM" },
    { slug: "ui-ux-design", title: "UI/UX Design", category: "Design", tag: "New cohort", description: "Design systems, wireframes and portfolio-ready case studies in Figma.", duration_label: "16 weeks", modules_count: 0, projects_count: 4, fee_pkr: 38000, instalments_count: 2, next_batch_date: "12 Jan 2027", seats_left: 9, status: "published", instructor_id: instructor2, created_by: adminId, illustration: "pen-tool", topics: ["Figma", "Design Systems", "Prototyping"], schedule_summary: "Tue/Thu · 6:00 PM" },
    { slug: "data-analytics", title: "Data Analytics", category: "Data", tag: "Evening", description: "SQL, dashboards and Python-driven analysis for business teams.", duration_label: "14 weeks", modules_count: 0, projects_count: 3, fee_pkr: 35000, instalments_count: 2, next_batch_date: "19 Jan 2027", seats_left: 11, status: "published", instructor_id: instructor1, created_by: adminId, illustration: "chart-cube", topics: ["SQL", "Python", "Dashboards"], schedule_summary: "Sat/Sun · 10:00 AM" },
    { slug: "cybersecurity", title: "Cybersecurity Fundamentals", category: "Security", tag: "Draft", description: "Network defence, secure coding and SOC workflows.", duration_label: "18 weeks", modules_count: 0, projects_count: 4, fee_pkr: 52000, instalments_count: 4, next_batch_date: "02 Feb 2027", seats_left: 20, status: "draft", instructor_id: instructor2, created_by: adminId, illustration: "shield", topics: ["Networking", "Linux", "Ethical Hacking"], schedule_summary: "Mon/Thu · 8:00 PM" },
  ];
  const { data: courseRows, error: cErr } = await sb.from("courses").upsert(courses, { onConflict: "slug" }).select();
  if (cErr) throw new Error(`courses: ${cErr.message}`);
  const courseId = Object.fromEntries(courseRows.map((c) => [c.slug, c.id]));
  console.log("courses ready");

  // ---- Batches (deterministic ids for idempotent reseeding) --------------------
  const batches = [
    { name: "MERN — Batch 04", course_id: courseId["mern-stack"], instructor_id: instructor1, start_date: d(-85), timing: "Mon/Wed/Fri · 7:00 PM", capacity: 30, student_count: 4, attendance_pct: 86, completion_pct: 80, is_active: true },
    { name: "UI/UX — Batch 03", course_id: courseId["ui-ux-design"], instructor_id: instructor2, start_date: d(-60), timing: "Tue/Thu · 6:00 PM", capacity: 25, student_count: 4, attendance_pct: 82, completion_pct: 68, is_active: true },
    { name: "Data — Batch 02", course_id: courseId["data-analytics"], instructor_id: instructor1, start_date: d(-50), timing: "Sat/Sun · 10:00 AM", capacity: 25, student_count: 4, attendance_pct: 80, completion_pct: 54, is_active: true },
    { name: "Cyber — Batch 01", course_id: courseId["cybersecurity"], instructor_id: instructor2, start_date: d(-10), timing: "Mon/Thu · 8:00 PM", capacity: 20, student_count: 0, attendance_pct: 0, completion_pct: 0, is_active: false },
  ];
  const batchIds = {
    mern: "11111111-1111-4111-8111-111111111111",
    uiux: "22222222-2222-4222-8222-222222222222",
    data: "33333333-3333-4333-8333-333333333333",
    cyber: "44444444-4444-4444-8444-444444444444",
  };
  const batchRows2 = [
    { id: batchIds.mern, ...batches[0] },
    { id: batchIds.uiux, ...batches[1] },
    { id: batchIds.data, ...batches[2] },
    { id: batchIds.cyber, ...batches[3] },
  ];
  const { error: bErr2 } = await sb.from("batches").upsert(batchRows2);
  if (bErr2) throw new Error(`batches: ${bErr2.message}`);
  console.log("batches ready");

  // ---- Enrollments ------------------------------------------------------------
  const enrollments = [
    { student_id: student1, batch_id: batchIds.mern, course_id: courseId["mern-stack"], enrolled_at: d(-85), progress_pct: 80, lessons_completed: 24, lessons_total: 30, level: "intermediate", attendance_pct: 88, fee_plan: "installment", status: "active" },
    { student_id: student2, batch_id: batchIds.mern, course_id: courseId["mern-stack"], enrolled_at: d(-83), progress_pct: 64, lessons_completed: 19, lessons_total: 30, level: "beginner", attendance_pct: 84, fee_plan: "installment", status: "active" },
    { student_id: student3, batch_id: batchIds.data, course_id: courseId["data-analytics"], enrolled_at: d(-50), progress_pct: 55, lessons_completed: 12, lessons_total: 22, level: "beginner", attendance_pct: 80, fee_plan: "full_paid", status: "active" },
    { student_id: student4, batch_id: batchIds.uiux, course_id: courseId["ui-ux-design"], enrolled_at: d(-60), progress_pct: 70, lessons_completed: 17, lessons_total: 25, level: "intermediate", attendance_pct: 86, fee_plan: "pending", status: "active" },
    { student_id: student2, batch_id: batchIds.uiux, course_id: courseId["ui-ux-design"], enrolled_at: d(-58), progress_pct: 40, lessons_completed: 10, lessons_total: 25, level: "beginner", attendance_pct: 78, fee_plan: "pending", status: "active" },
    { student_id: student5, batch_id: batchIds.mern, course_id: courseId["mern-stack"], enrolled_at: d(-40), progress_pct: 30, lessons_completed: 2, lessons_total: 30, level: "beginner", attendance_pct: 90, fee_plan: "installment", status: "active" },
    { student_id: student6, batch_id: batchIds.uiux, course_id: courseId["ui-ux-design"], enrolled_at: d(-35), progress_pct: 20, lessons_completed: 1, lessons_total: 25, level: "beginner", attendance_pct: 85, fee_plan: "full_paid", status: "active" },
  ];
  const { error: eErr } = await sb.from("enrollments").upsert(enrollments, { onConflict: "student_id,course_id" });
  if (eErr) throw new Error(`enrollments: ${eErr.message}`);
  console.log("enrollments ready");

  // ---- Modules + Lessons -------------------------------------------------------
  const moduleDefs: Array<{ id: string; course: string; title: string }> = [
    { id: "b0000000-0000-4000-8000-000000000101", course: "mern-stack", title: "Module 01 · React State & Hooks" },
    { id: "b0000000-0000-4000-8000-000000000102", course: "mern-stack", title: "Module 02 · Node.js & Express" },
    { id: "b0000000-0000-4000-8000-000000000103", course: "mern-stack", title: "Module 03 · MongoDB & APIs" },
    { id: "b0000000-0000-4000-8000-000000000104", course: "ui-ux-design", title: "Module 01 · Design Foundations" },
    { id: "b0000000-0000-4000-8000-000000000105", course: "ui-ux-design", title: "Module 02 · Figma Systems" },
    { id: "b0000000-0000-4000-8000-000000000106", course: "data-analytics", title: "Module 01 · SQL Window Functions" },
    { id: "b0000000-0000-4000-8000-000000000107", course: "data-analytics", title: "Module 02 · Python for Analysis" },
    { id: "b0000000-0000-4000-8000-000000000108", course: "cybersecurity", title: "Module 01 · Networking Basics" },
  ];
  const { data: modRows, error: mErr } = await sb.from("modules").upsert(
    moduleDefs.map((m, i) => ({
      id: m.id,
      course_id: courseId[m.course as keyof typeof courseId],
      title: m.title,
      position: i + 1,
    })),
    { onConflict: "id" }
  ).select();
  if (mErr) throw new Error(`modules: ${mErr.message}`);
  void modRows;

  const lessonDefs: Array<{
    id: string; module: string; course: string; n: number; title: string;
    type: "video" | "notes" | "code"; secs: number; pos: number;
    video: string; overview: string; status: "draft" | "published";
  }> = [
    { id: "b0000000-0000-4000-8000-000000000201", module: "b0000000-0000-4000-8000-000000000101", course: "mern-stack", n: 24, title: "Custom Hooks & Form State Patterns", type: "video", secs: 2280, pos: 1, video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", overview: "Extract repeated validation and fetch state into clean reusable hooks.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000202", module: "b0000000-0000-4000-8000-000000000102", course: "mern-stack", n: 25, title: "Express Middleware & Error Boundaries", type: "video", secs: 2400, pos: 1, video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", overview: "Build robust middleware chains and centralised error handling.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000203", module: "b0000000-0000-4000-8000-000000000102", course: "mern-stack", n: 26, title: "Zod Payload Validation", type: "notes", secs: 1500, pos: 2, video: "", overview: "Schema-first request validation with Zod and typed error responses.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000204", module: "b0000000-0000-4000-8000-000000000103", course: "mern-stack", n: 27, title: "Mongo Aggregation Pipelines", type: "code", secs: 2700, pos: 1, video: "", overview: "Write aggregation pipelines for cohort and retention reporting.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000205", module: "b0000000-0000-4000-8000-000000000103", course: "mern-stack", n: 28, title: "Deployment Checklist (Draft)", type: "notes", secs: 900, pos: 2, video: "", overview: "Production deployment checklist — still in draft.", status: "draft" },
    { id: "b0000000-0000-4000-8000-000000000206", module: "b0000000-0000-4000-8000-000000000104", course: "ui-ux-design", n: 1, title: "Design Tokens & Grids", type: "video", secs: 2100, pos: 1, video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", overview: "Spacing, radii and colour tokens that keep UI consistent.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000207", module: "b0000000-0000-4000-8000-000000000105", course: "ui-ux-design", n: 2, title: "Auto-layout Component Kit", type: "notes", secs: 1800, pos: 1, video: "", overview: "Build responsive component kits in Figma with auto-layout.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000208", module: "b0000000-0000-4000-8000-000000000106", course: "data-analytics", n: 1, title: "Window Functions Deep Dive", type: "video", secs: 2500, pos: 1, video: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", overview: "ROW_NUMBER, LAG and running totals for cohort analysis.", status: "published" },
    { id: "b0000000-0000-4000-8000-000000000209", module: "b0000000-0000-4000-8000-000000000108", course: "cybersecurity", n: 1, title: "OSI Model & Packet Capture", type: "video", secs: 2400, pos: 1, video: "", overview: "Networking fundamentals and reading pcaps.", status: "draft" },
  ];
  const { error: lErr } = await sb.from("lessons").upsert(
    lessonDefs.map((l) => ({
      id: l.id,
      module_id: l.module,
      course_id: courseId[l.course as keyof typeof courseId],
      lesson_number: l.n,
      title: l.title,
      type: l.type,
      duration_seconds: l.secs,
      position: l.pos,
      video_source: l.video ? "url" : "none",
      video_url: l.video,
      overview: l.overview,
      status: l.status,
    })),
    { onConflict: "id" }
  );
  if (lErr) throw new Error(`lessons: ${lErr.message}`);
  console.log("modules + lessons ready");

  // Recompute enrollments.lessons_total from the real seeded lessons, and
  // keep lessons_completed / progress_pct consistent with it.
  const lessonCountByCourse = new Map<string, number>();
  for (const l of lessonDefs) {
    const cid = courseId[l.course as keyof typeof courseId];
    lessonCountByCourse.set(cid, (lessonCountByCourse.get(cid) ?? 0) + 1);
  }
  const fixedEnrollments = enrollments.map((e) => {
    const total = lessonCountByCourse.get(e.course_id) ?? e.lessons_total;
    const completed = Math.min(e.lessons_completed, total);
    return {
      ...e,
      lessons_total: total,
      lessons_completed: completed,
      progress_pct: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });
  const { error: eErr2 } = await sb
    .from("enrollments")
    .upsert(fixedEnrollments, { onConflict: "student_id,course_id" });
  if (eErr2) throw new Error(`enrollments recompute: ${eErr2.message}`);

  // ---- Lesson resources (metadata; real files uploaded by instructor later) ----
  const resources = [
    { id: "b0000000-0000-4000-8000-000000000301", lesson_id: "b0000000-0000-4000-8000-000000000201", label: "Hook Patterns Cheatsheet", file_type: "PDF", size_bytes: 1468006 },
    { id: "b0000000-0000-4000-8000-000000000302", lesson_id: "b0000000-0000-4000-8000-000000000201", label: "Starter Repo & Exercises", file_type: "ZIP", size_bytes: 4404019 },
    { id: "b0000000-0000-4000-8000-000000000303", lesson_id: "b0000000-0000-4000-8000-000000000202", label: "Express Error Handling Guide", file_type: "PDF", size_bytes: 980000 },
  ];
  await sb.from("lesson_resources").upsert(resources, { onConflict: "id" });

  // ---- Assignments + quiz ------------------------------------------------------
  const assignments = [
    { id: "b0000000-0000-4000-8000-000000000401", course_id: courseId["mern-stack"], batch_id: batchIds.mern, module_id: "b0000000-0000-4000-8000-000000000102", kind: "assignment", title: "Express Student Attendance API", instructions: "Build GET/POST endpoints for marking batch attendance with Zod payload validation.", deadline: ts(3), max_score: 10, pass_score: 5, required_for_certificate: true, submission_type: "github", time_limit_minutes: null, created_by: instructor1 },
    { id: "b0000000-0000-4000-8000-000000000402", course_id: courseId["mern-stack"], batch_id: batchIds.mern, module_id: "b0000000-0000-4000-8000-000000000101", kind: "assignment", title: "React Custom Hooks Dashboard Filter", instructions: "Implement a debounced search + multi-pill filter hook.", deadline: ts(-3), max_score: 10, pass_score: 5, required_for_certificate: false, submission_type: "both", time_limit_minutes: null, created_by: instructor1 },
    { id: "b0000000-0000-4000-8000-000000000403", course_id: courseId["ui-ux-design"], batch_id: batchIds.uiux, module_id: "b0000000-0000-4000-8000-000000000105", kind: "assignment", title: "Mobile Fee Ledger Component Kit", instructions: "Deliver auto-layout cards, status pills and empty states in Figma or ZIP.", deadline: ts(7), max_score: 10, pass_score: 5, required_for_certificate: true, submission_type: "file", time_limit_minutes: null, created_by: instructor2 },
    { id: "b0000000-0000-4000-8000-000000000404", course_id: courseId["data-analytics"], batch_id: batchIds.data, module_id: "b0000000-0000-4000-8000-000000000106", kind: "assignment", title: "SQL Batch Dropout Cohort Query", instructions: "Write a SQL script reporting weekly attendance retention per cohort.", deadline: ts(9), max_score: 10, pass_score: 5, required_for_certificate: false, submission_type: "github", time_limit_minutes: null, created_by: instructor1 },
    { id: "b0000000-0000-4000-8000-000000000405", course_id: courseId["mern-stack"], batch_id: batchIds.mern, module_id: "b0000000-0000-4000-8000-000000000101", kind: "quiz", title: "React Hooks Fundamentals Quiz", instructions: "10-minute quiz on hooks rules and dependencies.", deadline: ts(5), max_score: 10, pass_score: 6, required_for_certificate: false, submission_type: "both", time_limit_minutes: 10, created_by: instructor1 },
  ];
  const { error: aErr } = await sb.from("assignments").upsert(assignments, { onConflict: "id" });
  if (aErr) throw new Error(`assignments: ${aErr.message}`);

  const quizQuestions = [
    { id: "b0000000-0000-4000-8000-000000000501", assignment_id: "b0000000-0000-4000-8000-000000000405", question: "What does useEffect run after?", options: ["Render", "Commit", "Unmount", "State init"], correct_index: 1, marks: 2, position: 1 },
    { id: "b0000000-0000-4000-8000-000000000502", assignment_id: "b0000000-0000-4000-8000-000000000405", question: "Which hook manages local component state?", options: ["useEffect", "useState", "useMemo", "useRef"], correct_index: 1, marks: 2, position: 2 },
    { id: "b0000000-0000-4000-8000-000000000503", assignment_id: "b0000000-0000-4000-8000-000000000405", question: "What is the correct dependency array for []?", options: ["Run once", "Run never", "Run always", "Invalid"], correct_index: 0, marks: 1, position: 3 },
    { id: "b0000000-0000-4000-8000-000000000504", assignment_id: "b0000000-0000-4000-8000-000000000405", question: "useCallback is used to memoize…", options: ["Values", "Functions", "Components", "Context"], correct_index: 1, marks: 2, position: 4 },
    { id: "b0000000-0000-4000-8000-000000000505", assignment_id: "b0000000-0000-4000-8000-000000000405", question: "Rules of Hooks require hooks be called…", options: ["Conditionally", "At top level only", "In loops", "In classes"], correct_index: 1, marks: 3, position: 5 },
  ];
  await sb.from("quiz_questions").upsert(quizQuestions, { onConflict: "id" });
  console.log("assignments + quiz ready");

  // ---- Submissions ---------------------------------------------------------------
  const submissions = [
    { id: "b0000000-0000-4000-8000-000000000601", assignment_id: "b0000000-0000-4000-8000-000000000402", student_id: student1, github_url: "https://github.com/hamza-rauf/filter-hook", file_name: null, answers: null, score: 8, feedback: "Clean hook design. Add tests for debounce edge cases.", status: "graded", is_late: false, submitted_at: ts(-5), graded_by: instructor1, graded_at: ts(-4) },
    { id: "b0000000-0000-4000-8000-000000000602", assignment_id: "b0000000-0000-4000-8000-000000000404", student_id: student3, github_url: "https://github.com/usman-ali/dropout-query", file_name: null, answers: null, score: null, feedback: null, status: "submitted", is_late: false, submitted_at: ts(-1), graded_by: null, graded_at: null },
    { id: "b0000000-0000-4000-8000-000000000603", assignment_id: "b0000000-0000-4000-8000-000000000405", student_id: student1, github_url: null, file_name: null, answers: { "b0000000-0000-4000-8000-000000000501": 1, "b0000000-0000-4000-8000-000000000502": 1, "b0000000-0000-4000-8000-000000000503": 0, "b0000000-0000-4000-8000-000000000504": 1, "b0000000-0000-4000-8000-000000000505": 1 }, score: 10, feedback: null, status: "graded", is_late: false, submitted_at: ts(-2), graded_by: instructor1, graded_at: ts(-2) },
  ];
  await sb.from("submissions").upsert(submissions, { onConflict: "id" });

  // ---- Payments -------------------------------------------------------------------
  // Idempotent by LOGICAL key (student + batch + instalment_label), not just
  // id — seed.sql used to insert id-less rows on every run, creating dupes.
  const payments = [
    { id: "b0000000-0000-4000-8000-000000000c01", receipt_no: "", student_id: student1, batch_id: batchIds.mern, instalment_label: "Instalment 1 of 3", amount_pkr: 15000, paid_pkr: 15000, due_pkr: 30000, due_date: d(20), paid_at: ts(-80), status: "installment_plan" },
    { id: "b0000000-0000-4000-8000-000000000c02", receipt_no: "", student_id: student3, batch_id: batchIds.data, instalment_label: "Full payment", amount_pkr: 35000, paid_pkr: 35000, due_pkr: 0, due_date: null, paid_at: ts(-48), status: "paid" },
    { id: "b0000000-0000-4000-8000-000000000c03", receipt_no: "", student_id: student4, batch_id: batchIds.uiux, instalment_label: "Pending enrolment fee", amount_pkr: 38000, paid_pkr: 0, due_pkr: 38000, due_date: d(12), paid_at: null, status: "pending_dues" },
  ];
  const { data: existingPayments } = await sb
    .from("payments")
    .select("student_id, batch_id, instalment_label")
    .in("student_id", payments.map((p) => p.student_id));
  const seenKeys = new Set(
    (existingPayments ?? []).map((p) => `${p.student_id}|${p.batch_id}|${p.instalment_label}`)
  );
  const newPayments = payments.filter(
    (p) => !seenKeys.has(`${p.student_id}|${p.batch_id}|${p.instalment_label}`)
  );
  if (newPayments.length) {
    await sb.from("payments").upsert(newPayments, { onConflict: "id" });
  }
  console.log(`payments ready (${newPayments.length} inserted, ${payments.length - newPayments.length} already present)`);

  // ---- Attendance (6 sessions) ------------------------------------------------------
  const sessionDates = [d(-30), d(-27), d(-24), d(-20), d(-17), d(-14)];
  const attRows: Array<{ batch_id: string; student_id: string; session_date: string; status: string; marked_by: string }> = [];
  const patterns: Record<string, string[]> = {
    [student1]: ["present", "present", "present", "absent", "present", "present"],
    [student2]: ["present", "present", "present", "present", "present", "present"],
    [student3]: ["present", "absent", "present", "present", "absent", "present"],
    [student4]: ["present", "present", "late", "present", "present", "absent"],
  };
  for (const [sid, batchId] of [[student1, batchIds.mern], [student2, batchIds.mern], [student3, batchIds.data], [student4, batchIds.uiux]] as const) {
    patterns[sid].forEach((st, i) =>
      attRows.push({ batch_id: batchId, student_id: sid, session_date: sessionDates[i], status: st, marked_by: instructor1 })
    );
  }
  await sb.from("attendance").upsert(attRows, { onConflict: "batch_id,student_id,session_date" });

  // ---- Announcements ------------------------------------------------------------------
  const announcements = [
    { id: "b0000000-0000-4000-8000-000000000701", batch_id: batchIds.mern, course_id: null, author_id: instructor1, title: "React hooks Q&A today, 7:00 PM", body: "Join the live Q&A in the batch channel. Bring your custom hook questions.", tag: "LIVE CLASS", live_link: "https://meet.google.com/abc-defg-hij", created_at: ts(0, 10) },
    { id: "b0000000-0000-4000-8000-000000000702", batch_id: batchIds.mern, course_id: null, author_id: adminId, title: "Express API assignment deadline reminder", body: "Assignment 01 is due in 3 days. Late submissions are accepted but marked.", tag: "UPDATE", live_link: null, created_at: ts(-2, 16) },
    { id: "b0000000-0000-4000-8000-000000000703", batch_id: batchIds.uiux, course_id: null, author_id: instructor2, title: "Design critique session moved to Lab 2", body: "Thursday's critique moves to Lab 2 — same time.", tag: "UPDATE", live_link: null, created_at: ts(-4, 14) },
  ];
  await sb.from("announcements").upsert(announcements, { onConflict: "id" });
  await sb.from("announcement_reads").upsert(
    [{ announcement_id: "b0000000-0000-4000-8000-000000000701", user_id: student1, read_at: ts(0, 11) }],
    { onConflict: "announcement_id,user_id" }
  );

  // ---- Conversations + messages ----------------------------------------------------------
  const convDirect = "b0000000-0000-4000-8000-000000000801";
  await sb.from("conversations").upsert({ id: convDirect, kind: "direct" }, { onConflict: "id" });
  await sb.from("conversation_participants").upsert([
    { conversation_id: convDirect, user_id: student1 },
    { conversation_id: convDirect, user_id: instructor1 },
  ], { onConflict: "conversation_id,user_id" });
  await sb.from("messages").upsert([
    { id: "b0000000-0000-4000-8000-000000000901", conversation_id: convDirect, sender_id: student1, body: "Sir, can we get an extension on the attendance API?", created_at: ts(-1, 18) },
    { id: "b0000000-0000-4000-8000-000000000902", conversation_id: convDirect, sender_id: instructor1, body: "Yes — deadline moved to Friday. Keep the Zod validation strict.", created_at: ts(-1, 19) },
  ], { onConflict: "id" });

  const convBatch = "b0000000-0000-4000-8000-000000000802";
  await sb.from("conversations").upsert({ id: convBatch, kind: "batch", batch_id: batchIds.mern }, { onConflict: "id" });
  for (const uid of [student1, student2, instructor1, adminId]) {
    await sb.from("conversation_participants").upsert({ conversation_id: convBatch, user_id: uid }, { onConflict: "conversation_id,user_id" });
  }
  await sb.from("messages").upsert([
    { id: "b0000000-0000-4000-8000-000000000903", conversation_id: convBatch, sender_id: instructor1, body: "Reminder: hooks Q&A at 7 PM tonight.", created_at: ts(0, 9) },
    { id: "b0000000-0000-4000-8000-000000000904", conversation_id: convBatch, sender_id: student2, body: "Will join — sending my useDebounce hook for review.", created_at: ts(0, 9, 30) },
  ], { onConflict: "id" });

  // ---- Schedule events ---------------------------------------------------------------------
  const sched = [
    { id: "b0000000-0000-4000-8000-000000000a01", batch_id: batchIds.mern, course_title: "Full Stack (MERN)", title: "Live class — React hooks", day_index: 5, date_num: 12, start_hour: 19, duration_hours: 1, kind: "live", join_url: "https://meet.google.com/abc-defg-hij", instructor_name: "Ayesha Tariq", room_label: "Portal Stream" },
    { id: "b0000000-0000-4000-8000-000000000a02", batch_id: batchIds.mern, course_title: "Full Stack (MERN)", title: "Assignment 01 due", day_index: 6, date_num: 14, start_hour: 14, duration_hours: 1, kind: "deadline", join_url: null, instructor_name: "Ayesha Tariq", room_label: "—" },
    { id: "b0000000-0000-4000-8000-000000000a03", batch_id: batchIds.data, course_title: "Data Analytics", title: "SQL lab — window functions", day_index: 0, date_num: 13, start_hour: 10, duration_hours: 2, kind: "lab", join_url: null, instructor_name: "Ayesha Tariq", room_label: "Lab 1" },
  ];
  await sb.from("schedule_events").upsert(sched, { onConflict: "id" });

  // ---- Certificate for the completed student (Hamza finishes all lessons +
  // required assignments? he has asg-1 pending — issue anyway as demo) ----------
  await sb.from("certificates").upsert({
    id: "b0000000-0000-4000-8000-000000000b01",
    certificate_id: "FGL-2026-0418",
    student_id: student1,
    course_id: courseId["mern-stack"],
    batch_id: batchIds.mern,
    grade: "Distinction",
    status: "issued",
    issued_at: d(-10),
  }, { onConflict: "id" });

  // ---- Lesson progress for Hamza (24/30 done) ------------------------------------------
  // Only real lesson ids can be referenced (FK). Enrollment counters carry the
  // headline progress numbers; lesson_progress rows reflect the seeded lessons.
  const progressRows = lessonDefs
    .filter((l) => l.course === "mern-stack" && l.status === "published")
    .map((l, i) => ({
      student_id: student1,
      lesson_id: l.id,
      status: i < 24 ? "completed" : "in_progress",
      completed_at: i < 24 ? ts(-20 + i) : null,
    }));
  await sb.from("lesson_progress").upsert(progressRows, { onConflict: "student_id,lesson_id" });

  console.log("Seed complete.");
  console.log("Login: admin@forgeline.test / instructor@forgeline.test / student@forgeline.test");
  console.log(`Password for all seed users: ${password}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
