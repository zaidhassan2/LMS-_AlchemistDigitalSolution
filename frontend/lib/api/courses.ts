import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope, instructorScope } from "./scope";
import { Course, Module } from "@/lib/types";

export async function listCourses(scope: Scope): Promise<Course[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course[] }>("/courses");
    return res.data;
  }
  await apiDelay();
  if (scope.role === "admin") return [...db.courses];
  if (scope.role === "instructor") {
    const ids = new Set(instructorScope(scope).courseIds);
    return db.courses.filter((c) => ids.has(c.id) || c.created_by === scope.userId);
  }
  // Students only see published courses they are enrolled in.
  const courseIds = new Set(
    db.enrollments.filter((e) => e.student_id === scope.userId).map((e) => e.course_id)
  );
  return db.courses.filter(
    (c) => courseIds.has(c.id) && c.status === "Published"
  );
}

export async function listAllCoursesForPicker(scope: Scope): Promise<Course[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course[] }>("/courses/picker");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "admin") return [...db.courses];
  return db.courses.filter((c) => c.status === "Published");
}

export async function toggleCourseStatus(
  scope: Scope,
  courseId: string
): Promise<Course> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course }>(`/courses/${courseId}/toggle-status`, {
      method: "POST",
    });
    return res.data;
  }
  await apiDelay(300);
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "instructor") {
    if (course.instructor_id !== scope.userId && course.created_by !== scope.userId) {
      throw new Error("Forbidden");
    }
  } else if (scope.role !== "admin") {
    throw new Error("Forbidden");
  }
  course.status = course.status === "Published" ? "Draft" : "Published";
  return { ...course };
}

export async function assignCourseInstructor(
  scope: Scope,
  courseId: string,
  instructorId: string
): Promise<Course> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course }>(`/courses/${courseId}/instructor`, {
      method: "POST",
      body: JSON.stringify({ instructor_id: instructorId }),
    });
    return res.data;
  }
  await apiDelay(300);
  if (scope.role !== "admin") throw new Error("Forbidden");
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  course.instructor_id = instructorId;
  return { ...course };
}

export async function updateCourse(
  scope: Scope,
  courseId: string,
  patch: {
    title?: string;
    description?: string;
    duration_label?: string;
    fee_pkr?: number;
    instalments_count?: number;
    thumbnail_url?: string;
    status?: Course["status"];
  }
): Promise<Course> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course }>(`/courses/${courseId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    return res.data;
  }
  await apiDelay(350);
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new Error("Course not found.");
  if (scope.role === "instructor") {
    if (course.instructor_id !== scope.userId && course.created_by !== scope.userId) {
      throw new Error("Forbidden");
    }
  } else if (scope.role !== "admin") {
    throw new Error("Forbidden");
  }
  Object.assign(course, patch);
  return { ...course };
}

export async function createCourse(
  scope: Scope,
  input: {
    title: string;
    category: Course["category"];
    description: string;
    duration_label: string;
    fee_pkr: number;
    instalments_count: number;
    thumbnail_url?: string;
  }
): Promise<Course> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Course }>("/courses", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.data;
  }
  await apiDelay(450);
  if (scope.role !== "admin" && scope.role !== "instructor") {
    throw new Error("Forbidden");
  }
  const course: Course = {
    id: `course-${Date.now().toString(36)}`,
    slug: input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    title: input.title,
    category: input.category,
    tag: "New",
    description: input.description,
    duration_label: input.duration_label,
    modules_count: 0,
    projects_count: 0,
    fee_pkr: input.fee_pkr,
    instalments_count: input.instalments_count,
    next_batch_date: "05 Jan 2027",
    seats_left: 30,
    status: "Draft",
    instructor_id: scope.userId,
    illustration: "laptop",
    topics: [],
    schedule_summary: "To be scheduled",
    thumbnail_url: input.thumbnail_url,
    created_by: scope.userId,
  };
  db.courses.push(course);
  db.modules.push({
    id: `mod-${Date.now().toString(36)}`,
    course_id: course.id,
    title: "Module 01 · Getting started",
    order_index: 1,
  });
  course.modules_count = 1;
  return { ...course };
}

export async function listModulesForCourse(
  scope: Scope,
  courseId: string
): Promise<Module[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Module[] }>("/modules");
    return res.data
      .filter((m) => m.course_id === courseId)
      .sort((a, b) => a.order_index - b.order_index);
  }
  await apiDelay(120);
  return db.modules
    .filter((m) => m.course_id === courseId)
    .sort((a, b) => a.order_index - b.order_index)
    .map((m) => ({ ...m }));
}

// Upload a course thumbnail image (real mode). Returns the public URL.
export async function uploadCourseThumbnail(
  scope: Scope,
  courseId: string,
  file: File
): Promise<string> {
  if (!isSupabaseConfigured()) {
    return URL.createObjectURL(file);
  }
  const fd = new FormData();
  fd.append("file", file);
  const res = await apiFetch<{ data: { url: string } }>(
    `/courses/${courseId}/thumbnail`,
    { method: "POST", body: fd }
  );
  return res.data.url;
}
