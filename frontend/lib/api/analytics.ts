import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Batch, Course, Enrollment, Module, Profile } from "@/lib/types";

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

export async function listEnrollments(scope: Scope): Promise<Enrollment[]> {
  const res = await apiFetch<{ data: Enrollment[] }>("/enrollments");
  return res.data;
}

export async function listProfiles(scope: Scope): Promise<Profile[]> {
  const res = await apiFetch<{ data: Profile[] }>("/profiles");
  return res.data;
}

export async function listScheduleEvents(scope: Scope) {
  const res = await apiFetch<{ data: import("@/lib/types").ScheduleEvent[] }>(
    "/schedule"
  );
  return res.data;
}

export type { Submission } from "@/lib/types";

// Public marketing catalog for the landing page — no auth required.
export async function getPublicCatalog() {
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
    lessons: res.data.lessons,
    modules: res.data.modules,
    instructors: res.data.instructors,
  };
}
