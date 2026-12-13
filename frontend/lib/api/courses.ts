import { apiFetch } from "./client";
import { Scope } from "./scope";
import { Course, Module } from "@/lib/types";

export async function listCourses(scope: Scope): Promise<Course[]> {
  const res = await apiFetch<{ data: Course[] }>("/courses");
  return res.data;
}

export async function listAllCoursesForPicker(scope: Scope): Promise<Course[]> {
  const res = await apiFetch<{ data: Course[] }>("/courses/picker");
  return res.data;
}

export async function toggleCourseStatus(
  scope: Scope,
  courseId: string
): Promise<Course> {
  const res = await apiFetch<{ data: Course }>(`/courses/${courseId}/toggle-status`, {
    method: "POST",
  });
  return res.data;
}

export async function assignCourseInstructor(
  scope: Scope,
  courseId: string,
  instructorId: string
): Promise<Course> {
  const res = await apiFetch<{ data: Course }>(`/courses/${courseId}/instructor`, {
    method: "POST",
    body: JSON.stringify({ instructor_id: instructorId }),
  });
  return res.data;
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
  const res = await apiFetch<{ data: Course }>(`/courses/${courseId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return res.data;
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
  const res = await apiFetch<{ data: Course }>("/courses", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function listModulesForCourse(
  scope: Scope,
  courseId: string
): Promise<Module[]> {
  const res = await apiFetch<{ data: Module[] }>("/modules");
  return res.data
    .filter((m) => m.course_id === courseId)
    .sort((a, b) => a.order_index - b.order_index);
}

// Upload a course thumbnail image. Returns the public URL.
export async function uploadCourseThumbnail(
  scope: Scope,
  courseId: string,
  file: File
): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await apiFetch<{ data: { url: string } }>(
    `/courses/${courseId}/thumbnail`,
    { method: "POST", body: fd }
  );
  return res.data.url;
}
