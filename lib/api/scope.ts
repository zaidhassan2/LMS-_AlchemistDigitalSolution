import { Role } from "@/lib/types";
import { db } from "./mock-db";

export type Scope = { role: Role; userId: string };

// Mirrors the RLS rules the backend will enforce:
// - student: only own enrollments/progress/submissions/grades/payments/certs,
//   and only Published lessons of enrolled courses/batches
// - instructor: only batches/courses assigned to them + those students' work
// - admin: everything
export function studentScope(scope: Scope) {
  return {
    enrollments: db.enrollments.filter((e) => e.student_id === scope.userId),
    batchIds: [
      ...Array.from(new Set(
        db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.batch_id)
      )),
    ],
    courseIds: [
      ...Array.from(new Set(
        db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.course_id)
      )),
    ],
  };
}

export function instructorScope(scope: Scope) {
  const batchIds = db.batches
    .filter((b) => b.instructor_id === scope.userId)
    .map((b) => b.id);
  const courseIds = db.courses
    .filter((c) => c.instructor_id === scope.userId || c.created_by === scope.userId)
    .map((c) => c.id);
  const studentIds = db.enrollments
    .filter((e) => batchIds.includes(e.batch_id) || courseIds.includes(e.course_id))
    .map((e) => e.student_id);
  return { batchIds, courseIds, studentIds: Array.from(new Set(studentIds)) };
}

export function isStudentEnrolled(scope: Scope, courseId: string): boolean {
  if (scope.role === "admin") return true;
  if (scope.role === "instructor") {
    const s = instructorScope(scope);
    return s.courseIds.includes(courseId) || s.batchIds.length > 0;
  }
  return studentScope(scope).courseIds.includes(courseId);
}

export function canViewLesson(scope: Scope, lesson: { course_id: string; status: "Draft" | "Published" }): boolean {
  if (scope.role === "admin" || scope.role === "instructor") {
    if (scope.role === "instructor") {
      const s = instructorScope(scope);
      return s.courseIds.includes(lesson.course_id);
    }
    return true;
  }
  return lesson.status === "Published" && isStudentEnrolled(scope, lesson.course_id);
}
