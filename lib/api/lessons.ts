import { apiDelay } from "./client";
import { db } from "./mock-db";
import { Scope, canViewLesson, instructorScope } from "./scope";
import { Lesson, LessonResource } from "@/lib/types";
import { LessonFormInput } from "@/lib/validation/lessons";
import { validateFile } from "@/lib/validation/common";

// Object URLs for uploaded lesson videos live for the session (mock upload).
// The real backend will return a storage URL with the same shape.
export const lessonVideoUrls = new Map<string, string>();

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

export async function listLessons(
  scope: Scope,
  courseId?: string
): Promise<Lesson[]> {
  await apiDelay(120);
  let lessons = [...db.lessons];
  if (courseId) lessons = lessons.filter((l) => l.course_id === courseId);
  if (scope.role === "student") {
    const courseIds = new Set(
      db.enrollments
        .filter((e) => e.student_id === scope.userId)
        .map((e) => e.course_id)
    );
    lessons = lessons.filter(
      (l) =>
        l.status === "Published" &&
        courseIds.has(l.course_id) &&
        db.courses.find((c) => c.id === l.course_id)?.status === "Published"
    );
  } else if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).courseIds);
    lessons = lessons.filter((l) => ids.has(l.course_id));
  }
  return lessons
    .sort((a, b) => a.order_index - b.order_index)
    .map((l) => ({ ...l, resources: l.resources.map((r) => ({ ...r })) }));
}

// Returns ALL lessons of a course the viewer may see the shell of — including
// Draft lessons — so the UI can render locked rows. Callers must check
// lesson.status/enrollment before allowing playback.
export async function listCourseLessonsForViewer(
  scope: Scope,
  courseId: string
): Promise<Lesson[]> {
  await apiDelay(120);
  let enrolled = false;
  if (scope.role === "admin") enrolled = true;
  else if (scope.role === "instructor") {
    enrolled = instructorScope(scope).courseIds.includes(courseId);
  } else {
    enrolled = db.enrollments.some(
      (e) => e.student_id === scope.userId && e.course_id === courseId
    );
  }
  if (!enrolled) return [];
  return db.lessons
    .filter((l) => l.course_id === courseId)
    .sort((a, b) => a.order_index - b.order_index)
    .map((l) => ({ ...l, resources: l.resources.map((r) => ({ ...r })) }));
}

export async function getLessonForStudent(
  scope: Scope,
  lessonId: string
): Promise<Lesson | null> {
  await apiDelay(120);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return null;
  if (!canViewLesson(scope, lesson)) return null;
  return { ...lesson, resources: lesson.resources.map((r) => ({ ...r })) };
}

export async function createLesson(
  scope: Scope,
  input: LessonFormInput & { module_id: string; course_id: string }
): Promise<Lesson> {
  await apiDelay(400);
  assertCanEditCourse(scope, input.course_id);
  const courseLessons = db.lessons.filter((l) => l.course_id === input.course_id);
  const nextNum =
    courseLessons.reduce((max, l) => Math.max(max, l.lesson_number), 0) + 1;
  const lesson: Lesson = {
    id: `lesson-${Date.now().toString(36)}`,
    module_id: input.module_id,
    course_id: input.course_id,
    lesson_number: nextNum,
    title: input.title,
    type: input.type,
    duration: input.duration || "30 min",
    order_index: courseLessons.length + 1,
    video_source: input.video_source === "url" ? "url" : input.type === "Video" ? "file" : "none",
    video_url: input.video_url,
    overview: input.overview ?? "",
    due_label: "Upcoming",
    status: input.status,
    resources: [],
  };
  db.lessons.push(lesson);
  return { ...lesson };
}

export async function updateLesson(
  scope: Scope,
  lessonId: string,
  patch: Partial<Lesson>
): Promise<Lesson> {
  await apiDelay(300);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  assertCanEditCourse(scope, lesson.course_id);
  Object.assign(lesson, patch);
  return { ...lesson };
}

export async function deleteLesson(scope: Scope, lessonId: string): Promise<void> {
  await apiDelay(300);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  db.lessons = db.lessons.filter((l) => l.id !== lessonId);
  // Renumber remaining lessons in the course
  db.lessons
    .filter((l) => l.course_id === lesson.course_id)
    .sort((a, b) => a.order_index - b.order_index)
    .forEach((l, i) => {
      l.order_index = i + 1;
      l.lesson_number = i + 1;
    });
}

export async function uploadLessonVideo(
  scope: Scope,
  lessonId: string,
  file: File
): Promise<Lesson> {
  await apiDelay(400);
  const check = validateFile(file, "video");
  if (!check.ok) throw new Error(check.error);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) throw new Error("Lesson not found.");
  assertCanEditCourse(scope, lesson.course_id);
  const url = URL.createObjectURL(file);
  lessonVideoUrls.set(lessonId, url);
  lesson.video_source = "file";
  lesson.video_url = url;
  return { ...lesson };
}

export async function moveLesson(
  scope: Scope,
  lessonId: string,
  targetIndex: number
): Promise<void> {
  await apiDelay(200);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  const siblings = db.lessons
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const from = siblings.findIndex((l) => l.id === lessonId);
  if (from === -1) return;
  const clamped = Math.max(0, Math.min(siblings.length - 1, targetIndex));
  const [moved] = siblings.splice(from, 1);
  siblings.splice(clamped, 0, moved);
  siblings.forEach((l, i) => {
    l.order_index = i + 1;
    l.lesson_number = i + 1;
  });
}

export async function reorderLesson(
  scope: Scope,
  lessonId: string,
  direction: "up" | "down"
): Promise<void> {
  await apiDelay(200);
  const lesson = db.lessons.find((l) => l.id === lessonId);
  if (!lesson) return;
  assertCanEditCourse(scope, lesson.course_id);
  const siblings = db.lessons
    .filter((l) => l.module_id === lesson.module_id)
    .sort((a, b) => a.order_index - b.order_index);
  const idx = siblings.findIndex((l) => l.id === lessonId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= siblings.length) return;
  const tmp = siblings[idx].order_index;
  siblings[idx].order_index = siblings[swapIdx].order_index;
  siblings[swapIdx].order_index = tmp;
  siblings.sort((a, b) => a.order_index - b.order_index).forEach((l, i) => {
    l.lesson_number = i + 1;
  });
}
