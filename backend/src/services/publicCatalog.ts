import { serviceClient } from "../lib/supabase";
import { toCourseDTO, toLessonDTO } from "./content";

// Public marketing catalog — published courses with their published
// curriculum and instructor profiles. No auth; service client bypasses RLS,
// so ONLY published/non-sensitive fields are returned.
export async function getPublicCatalog() {
  const db = serviceClient;
  const { data: courses, error } = await db.from("courses").select("*").eq("status", "published");
  if (error) throw error;
  const courseRows = courses ?? [];
  const courseIds = courseRows.map((c) => c.id as string);
  if (!courseIds.length) {
    return { courses: [], modules: [], lessons: [], instructors: [] };
  }

  const [{ data: modules }, { data: lessons }] = await Promise.all([
    db.from("modules").select("*").in("course_id", courseIds).order("position"),
    db.from("lessons").select("*").in("course_id", courseIds).eq("status", "published").order("position"),
  ]);

  const lessonRows = lessons ?? [];

  const instructorIds = Array.from(new Set(
    courseRows.flatMap((c) => [c.instructor_id, c.created_by]).filter(Boolean) as string[]
  ));
  const { data: instructors } = instructorIds.length
    ? await db.from("profiles").select("*").in("id", instructorIds).eq("role", "instructor")
    : { data: [] };

  return {
    courses: courseRows.map(toCourseDTO),
    modules: (modules ?? []).map((m) => ({
      id: m.id, course_id: m.course_id, title: m.title, order_index: m.position,
    })),
    // Public preview: titles/curriculum only. Never expose unlisted video URLs
    // or private storage paths to logged-out visitors.
    lessons: lessonRows.map((l) => ({
      ...toLessonDTO(l, []),
      video_source: "none" as const,
      video_url: "",
      resources: [],
    })),
    instructors: (instructors ?? []).map((p) => ({
      id: p.id,
      full_name: p.full_name,
      role: p.role,
      avatar_initials: p.avatar_initials,
      avatar_color: p.avatar_color,
      city: p.city,
    })),
  };
}
