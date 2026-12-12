import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Module } from "@/lib/types";

function assertCanEditCourse(scope: Scope, courseId: string) {
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "admin") return course;
  if (
    scope.role === "instructor" &&
    (course.instructor_id === scope.userId || course.created_by === scope.userId)
  ) {
    return course;
  }
  throw new Error("Forbidden");
}

export async function listModules(scope: Scope): Promise<Module[]> {
  await apiDelay(120);
  const courseIds = new Set(
    scope.role === "admin"
      ? db.courses.map((c) => c.id)
      : scope.role === "instructor"
      ? db.courses
          .filter(
            (c) => c.instructor_id === scope.userId || c.created_by === scope.userId
          )
          .map((c) => c.id)
      : db.enrollments
          .filter((e) => e.student_id === scope.userId)
          .map((e) => e.course_id)
  );
  return db.modules
    .filter((m) => courseIds.has(m.course_id))
    .sort((a, b) => a.order_index - b.order_index)
    .map((m) => ({ ...m }));
}

export async function createModule(
  scope: Scope,
  courseId: string,
  title: string
): Promise<Module> {
  await apiDelay(300);
  const course = assertCanEditCourse(scope, courseId);
  const order =
    db.modules
      .filter((m) => m.course_id === courseId)
      .reduce((max, m) => Math.max(max, m.order_index), 0) + 1;
  const mod: Module = {
    id: `mod-${Date.now().toString(36)}`,
    course_id: courseId,
    title,
    order_index: order,
  };
  db.modules.push(mod);
  course.modules_count = db.modules.filter((m) => m.course_id === courseId).length;
  return { ...mod };
}

export async function renameModule(
  scope: Scope,
  moduleId: string,
  title: string
): Promise<Module> {
  await apiDelay(250);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) throw new Error("Module not found.");
  assertCanEditCourse(scope, mod.course_id);
  mod.title = title;
  return { ...mod };
}

export async function deleteModule(
  scope: Scope,
  moduleId: string
): Promise<void> {
  await apiDelay(350);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  const course = assertCanEditCourse(scope, mod.course_id);
  // Move lessons to no module? Block delete when lessons exist — safer.
  const lessonCount = db.lessons.filter((l) => l.module_id === moduleId).length;
  if (lessonCount > 0) {
    throw new Error(
      `Module has ${lessonCount} lesson${lessonCount === 1 ? "" : "s"}. Move or delete them first.`
    );
  }
  db.modules = db.modules.filter((m) => m.id !== moduleId);
  db.modules
    .filter((m) => m.course_id === mod.course_id)
    .sort((a, b) => a.order_index - b.order_index)
    .forEach((m, i) => (m.order_index = i + 1));
  course.modules_count = db.modules.filter(
    (m) => m.course_id === mod.course_id
  ).length;
}

export async function reorderModule(
  scope: Scope,
  moduleId: string,
  direction: "up" | "down"
): Promise<void> {
  await apiDelay(200);
  const mod = db.modules.find((m) => m.id === moduleId);
  if (!mod) return;
  assertCanEditCourse(scope, mod.course_id);
  const siblings = db.modules
    .filter((m) => m.course_id === mod.course_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((m) => m.id === moduleId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  const tmp = siblings[idx].order_index;
  siblings[idx].order_index = siblings[swapIdx].order_index;
  siblings[swapIdx].order_index = tmp;
}
