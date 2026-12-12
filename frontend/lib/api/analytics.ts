import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { ACADEMY_STATS } from "@/lib/mock-data";
import { Batch, Course, Enrollment, Module, Profile, Submission } from "@/lib/types";

export type DashboardStats = {
  activeStudents: number;
  publishedCourses: number;
  avgBatchCompletion: number;
  activeBatchesCount: number;
  pendingDuesPkr: number;
  toGradeCount: number;
  myBatches: Batch[];
  myCourses: Course[];
  myStudents: number;
  batchCompletion: { name: string; pct: number }[];
};

export async function getDashboardStats(scope: Scope): Promise<DashboardStats> {
  if (isSupabaseConfigured()) {
    const endpoint =
      scope.role === "admin" ? "/analytics/admin" : "/analytics/instructor";
    type AnalyticsData = {
      active_students: number;
      published_courses: number;
      avg_batch_completion: number;
      active_batches: number;
      pending_dues_pkr: number;
      to_grade: number;
      batch_completion: { name: string; pct: number }[];
    };
    const [statsRes, batchesRes, coursesRes, enrRes, paysRes] =
      await Promise.all([
        scope.role === "student"
          ? Promise.resolve(null)
          : apiFetch<{ data: AnalyticsData }>(endpoint),
        apiFetch<{ data: Batch[] }>("/batches"),
        apiFetch<{ data: Course[] }>("/courses"),
        apiFetch<{ data: Enrollment[] }>("/enrollments"),
        scope.role === "instructor"
          ? Promise.resolve({ data: { data: [] as { due_pkr: number; student_id: string }[] } })
          : apiFetch<{ data: { due_pkr: number; student_id: string }[] }>("/payments"),
      ]);
    const a = statsRes?.data;
    const batches = batchesRes.data;
    const courses = coursesRes.data;
    const enrollments = enrRes.data;
    const payments = (paysRes as { data: { data: { due_pkr: number; student_id: string }[] } }).data.data;
    const myBatches = batches;
    const myCourses = courses;
    const pendingDues = payments.reduce((sum: number, p: { due_pkr: number }) => sum + (p.due_pkr ?? 0), 0);
    return {
      activeStudents: a?.active_students ?? 0,
      publishedCourses: a?.published_courses ?? courses.filter((c) => c.status === "Published").length,
      avgBatchCompletion: a?.avg_batch_completion ?? 0,
      activeBatchesCount: a?.active_batches ?? batches.filter((b) => b.is_active).length,
      pendingDuesPkr: pendingDues,
      toGradeCount: a?.to_grade ?? 0,
      myBatches,
      myCourses,
      myStudents:
        scope.role === "instructor"
          ? new Set(enrollments.filter((e) => batches.some((b) => b.id === e.batch_id)).map((e) => e.student_id)).size
          : 0,
      batchCompletion: a?.batch_completion ?? batches.map((b) => ({ name: b.name, pct: b.completion_pct })),
    };
  }
  await apiDelay(150);
  const published = db.courses.filter((c) => c.status === "Published");

  let batches = db.batches;
  let courses = db.courses;
  let toGrade = 0;

  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    batches = db.batches.filter((b) => s.batchIds.includes(b.id));
    courses = db.courses.filter(
      (c) => s.courseIds.includes(c.id) || c.created_by === scope.userId
    );
    toGrade = db.submissions.filter(
      (sub) =>
        sub.status === "submitted" &&
        db.assignments.some(
          (a) =>
            a.id === sub.assignment_id &&
            (s.courseIds.includes(a.course_id) || s.batchIds.includes(a.batch_id))
        )
    ).length;
  } else if (scope.role === "student") {
    const courseIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.course_id)
    );
    const batchIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.batch_id)
    );
    batches = db.batches.filter((b) => batchIds.has(b.id));
    courses = db.courses.filter(
      (c) => courseIds.has(c.id) && c.status === "Published"
    );
  } else {
    toGrade = db.submissions.filter((s) => s.status === "submitted").length;
  }

  const pendingDues = db.payments
    .filter((p) => scope.role === "admin" || p.student_id === scope.userId)
    .reduce((sum, p) => sum + p.due_pkr, 0);

  return {
    activeStudents: ACADEMY_STATS.activeStudents,
    publishedCourses: scope.role === "admin" ? published.length : courses.filter((c) => c.status === "Published").length,
    avgBatchCompletion: ACADEMY_STATS.avgBatchCompletion,
    activeBatchesCount: batches.filter((b) => b.is_active).length || ACADEMY_STATS.activeBatchesCount,
    pendingDuesPkr: scope.role === "admin" ? pendingDues : pendingDues,
    toGradeCount: toGrade,
    myBatches: batches,
    myCourses: courses,
    myStudents:
      scope.role === "instructor"
        ? new Set(
            db.enrollments
              .filter((e) => batches.some((b) => b.id === e.batch_id))
              .map((e) => e.student_id)
          ).size
        : 0,
    batchCompletion: batches.map((b) => ({ name: b.name, pct: b.completion_pct })),
  };
}

export async function listEnrollments(scope: Scope): Promise<Enrollment[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Enrollment[] }>("/enrollments");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "admin") return db.enrollments.map((e) => ({ ...e }));
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    return db.enrollments.filter(
      (e) => s.batchIds.includes(e.batch_id) || s.courseIds.includes(e.course_id)
    );
  }
  return db.enrollments
    .filter((e) => e.student_id === scope.userId)
    .map((e) => ({ ...e }));
}

export async function listProfiles(scope: Scope): Promise<Profile[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Profile[] }>("/profiles");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "admin") return db.profiles.map((p) => ({ ...p }));
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    const ids = new Set([...s.studentIds, scope.userId]);
    return db.profiles.filter((p) => ids.has(p.id));
  }
  return db.profiles.filter((p) => p.id === scope.userId);
}

export async function listScheduleEvents(scope: Scope) {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: import("@/lib/types").ScheduleEvent[] }>(
      "/schedule"
    );
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "admin") return db.scheduleEvents.map((e) => ({ ...e }));
  if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).batchIds);
    return db.scheduleEvents.filter((e) => ids.has(e.batch_id));
  }
  const batchIds = new Set(
    db.enrollments
      .filter((e) => e.student_id === scope.userId)
      .map((e) => e.batch_id)
  );
  return db.scheduleEvents.filter((e) => batchIds.has(e.batch_id));
}

export type { Submission };

export async function getAcademyStats() {
  await apiDelay(120);
  const { ACADEMY_STATS } = await import("../mock-data");
  return ACADEMY_STATS;
}

// Public marketing catalog for the landing page — no auth required.
export async function getPublicCatalog() {
  const { LEARNING_TRACKS, ACADEMY_STATS } = await import("../mock-data");
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{
      data: {
        courses: Course[];
        modules: Module[];
        lessons: import("@/lib/types").Lesson[];
        instructors: Profile[];
      };
    }>("/public/catalog");
    return {
      courses: res.data.courses,
      tracks: LEARNING_TRACKS,
      lessons: res.data.lessons,
      modules: res.data.modules,
      instructors: res.data.instructors,
      stats: ACADEMY_STATS,
    };
  }
  await apiDelay(200);
  return {
    courses: [...db.courses],
    tracks: LEARNING_TRACKS,
    lessons: db.lessons.map((l) => ({ ...l })),
    modules: db.modules.map((m) => ({ ...m })),
    instructors: db.profiles.filter((p) => p.role === "instructor"),
    stats: ACADEMY_STATS,
  };
}

// Presentational chart fixtures (student dashboard). Served through the
// service layer so pages never import mock-data directly.
export async function getLessonPerformance() {
  await apiDelay(120);
  const { LESSON_PERFORMANCE_DATA } = await import("../mock-data");
  return LESSON_PERFORMANCE_DATA;
}

export async function getTimeSpentWeeks() {
  await apiDelay(120);
  const { TIME_SPENT_WEEKS } = await import("../mock-data");
  return TIME_SPENT_WEEKS;
}
