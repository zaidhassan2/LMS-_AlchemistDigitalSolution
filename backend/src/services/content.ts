import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../lib/supabase";
import { HttpError, type Role } from "../middleware/auth";
import { courseStatus, displayDate, formatBytes, formatDuration, lessonStatus, lessonType, toTitle } from "../utils/format";
import { durationToSeconds } from "../validation/content";
import type {
  CourseCreateInput, CourseUpdateInput, LessonCreateInput, LessonUpdateInput,
} from "../validation/content";
import { objectUrl, type Bucket } from "./storage";
import { maybeIssueCertificate } from "./certificates";

type Db = SupabaseClient;

// ---------------------------------------------------------------------------
// DTOs — shapes match /types/db.ts rows the frontend consumes.
// ---------------------------------------------------------------------------
export interface CourseDTO {
  id: string; slug: string; title: string; category: string; tag: string;
  description: string; duration_label: string; modules_count: number;
  projects_count: number; fee_pkr: number; instalments_count: number;
  next_batch_date: string; seats_left: number;
  status: "Published" | "Draft"; instructor_id: string;
  illustration: string; topics: string[]; schedule_summary: string;
  thumbnail_url?: string; created_by?: string;
}
export interface ModuleDTO { id: string; course_id: string; title: string; order_index: number }
export interface ResourceDTO {
  id: string; label: string; file_type: "PDF" | "DOCX" | "ZIP" | "PPTX";
  size: string; url?: string; storage_path?: string;
}
export interface LessonDTO {
  id: string; module_id: string; course_id: string; lesson_number: number;
  title: string; type: "Video" | "Notes" | "Code"; duration: string;
  order_index: number; video_source: "file" | "url" | "none"; video_url: string;
  overview: string; due_label?: string; status: "Published" | "Draft";
  resources: ResourceDTO[];
}
export interface ProgressDTO {
  id: string; student_id: string; lesson_id: string;
  status: "completed" | "in_progress" | "upcoming"; completed_at?: string;
}
export interface EnrollmentProgressDTO {
  id: string; student_id: string; batch_id: string; course_id: string;
  enrolled_at: string; progress_pct: number; lessons_completed: number;
  lessons_total: number; level: string; attendance_pct: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
async function getCourseRow(db: Db, courseId: string) {
  const { data, error } = await db.from("courses").select("*").eq("id", courseId).single();
  if (error || !data) throw new HttpError(404, "Course not found.");
  return data;
}

// Instructor may edit only courses they own (instructor_id or created_by).
export async function assertCourseEditable(db: Db, role: Role, userId: string, courseId: string) {
  const course = await getCourseRow(db, courseId);
  if (role === "admin") return course;
  if (role === "instructor" && (course.instructor_id === userId || course.created_by === userId)) {
    return course;
  }
  // 403 when the row is visible but not theirs; 404 when RLS hid it entirely.
  throw new HttpError(403, "You can only edit your own courses.");
}

async function getLessonRow(db: Db, lessonId: string) {
  const { data, error } = await db.from("lessons").select("*").eq("id", lessonId).single();
  if (error || !data) throw new HttpError(404, "Lesson not found.");
  return data;
}

async function assertLessonEditable(db: Db, role: Role, userId: string, lessonId: string) {
  const lesson = await getLessonRow(db, lessonId);
  await assertCourseEditable(db, role, userId, lesson.course_id as string);
  return lesson;
}

export async function resourcesFor(db: Db, lessonIds: string[]): Promise<Map<string, ResourceDTO[]>> {
  const map = new Map<string, ResourceDTO[]>();
  if (!lessonIds.length) return map;
  const { data } = await db.from("lesson_resources").select("*").in("lesson_id", lessonIds);
  for (const r of data ?? []) {
    const arr = map.get(r.lesson_id) ?? [];
    arr.push({
      id: r.id,
      label: r.label,
      file_type: (r.file_type as ResourceDTO["file_type"]) ?? "PDF",
      size: formatBytes(Number(r.size_bytes ?? 0)),
      storage_path: r.storage_path ?? undefined,
    });
    map.set(r.lesson_id, arr);
  }
  return map;
}

export function toLessonDTO(r: Record<string, unknown>, resources: ResourceDTO[] = []): LessonDTO {
  return {
    id: r.id as string,
    module_id: r.module_id as string,
    course_id: r.course_id as string,
    lesson_number: (r.lesson_number as number) ?? 1,
    title: r.title as string,
    type: lessonType(r.type as string) as LessonDTO["type"],
    duration: formatDuration(Number(r.duration_seconds ?? 1800)),
    order_index: (r.position as number) ?? 1,
    video_source: ((r.video_source as string) === "upload" ? "file" : (r.video_source as LessonDTO["video_source"])) ?? "none",
    video_url: (r.video_url as string) ?? "",
    overview: (r.overview as string) ?? "",
    due_label: (r.due_label as string) ?? undefined,
    status: lessonStatus(r.status as string) as LessonDTO["status"],
    resources,
  };
}

export function toCourseDTO(r: Record<string, unknown>): CourseDTO {
  return {
    id: r.id as string,
    slug: r.slug as string,
    title: r.title as string,
    category: (r.category as string) ?? "Development",
    tag: (r.tag as string) ?? "",
    description: (r.description as string) ?? "",
    duration_label: (r.duration_label as string) ?? "",
    modules_count: (r.modules_count as number) ?? 0,
    projects_count: (r.projects_count as number) ?? 0,
    fee_pkr: (r.fee_pkr as number) ?? 0,
    instalments_count: (r.instalments_count as number) ?? 1,
    next_batch_date: displayDate(r.next_batch_date as string),
    seats_left: (r.seats_left as number) ?? 0,
    status: courseStatus(r.status as string) as CourseDTO["status"],
    instructor_id: (r.instructor_id as string) ?? "",
    illustration: (r.illustration as string) ?? "laptop",
    topics: Array.isArray(r.topics) ? (r.topics as string[]) : [],
    schedule_summary: (r.schedule_summary as string) ?? "",
    thumbnail_url: (r.thumbnail_url as string) ?? undefined,
    created_by: (r.created_by as string) ?? undefined,
  };
}

const COURSE_COLS = "*";

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------
export async function getCourse(db: Db, role: Role, userId: string, courseId: string): Promise<CourseDTO> {
  const row = await getCourseRow(db, courseId);
  // Students may only open courses they are enrolled in (published catalog is
  // served separately by /public/catalog).
  if (role === "student") {
    const { data: e } = await db.from("enrollments").select("id")
      .eq("student_id", userId).eq("course_id", courseId).maybeSingle();
    if (!e) throw new HttpError(404, "Course not found.");
  }
  return toCourseDTO(row);
}

export async function listCourses(db: Db, role: Role, userId: string): Promise<CourseDTO[]> {
  let q = db.from("courses").select(COURSE_COLS).order("created_at", { ascending: false });
  if (role === "student") {
    const { data: enr } = await db.from("enrollments").select("course_id").eq("student_id", userId);
    const ids = Array.from(new Set((enr ?? []).map((e) => e.course_id)));
    if (!ids.length) return [];
    q = q.in("id", ids).eq("status", "published");
  } else if (role === "instructor") {
    q = q.or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map(toCourseDTO);
}

export async function listAllCoursesForPicker(db: Db, role: Role, userId: string): Promise<CourseDTO[]> {
  if (role === "admin") {
    const { data, error } = await db.from("courses").select(COURSE_COLS);
    if (error) throw error;
    return (data ?? []).map(toCourseDTO);
  }
  // instructor picker: own courses + published
  const { data, error } = await db.from("courses").select(COURSE_COLS);
  if (error) throw error;
  return (data ?? [])
    .filter((c) => c.status === "published" || c.instructor_id === userId || c.created_by === userId)
    .map(toCourseDTO);
}

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "course";
}

export async function createCourse(db: Db, userId: string, input: CourseCreateInput): Promise<CourseDTO> {
  const { data, error } = await db
    .from("courses")
    .insert({
      slug: `${slugify(input.title)}-${Date.now().toString(36)}`,
      title: input.title,
      category: input.category,
      description: input.description,
      duration_label: input.duration_label,
      fee_pkr: input.fee_pkr,
      instalments_count: input.instalments_count,
      thumbnail_url: input.thumbnail_url || null,
      status: "draft",
      instructor_id: userId,
      created_by: userId,
      illustration: "laptop",
      tag: "New",
    })
    .select()
    .single();
  if (error) throw new HttpError(500, "Could not create course.");

  // Mirror mock behavior: start every course with one module.
  await db.from("modules").insert({
    course_id: data.id,
    title: "Module 01 · Getting started",
    position: 1,
  });
  await db.from("courses").update({ modules_count: 1 }).eq("id", data.id);
  return toCourseDTO({ ...data, modules_count: 1 });
}

export async function updateCourse(
  db: Db, role: Role, userId: string, courseId: string, patch: CourseUpdateInput
): Promise<CourseDTO> {
  await assertCourseEditable(db, role, userId, courseId);
  const dbPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) dbPatch.title = patch.title;
  if (patch.description !== undefined) dbPatch.description = patch.description;
  if (patch.duration_label !== undefined) dbPatch.duration_label = patch.duration_label;
  if (patch.fee_pkr !== undefined) dbPatch.fee_pkr = patch.fee_pkr;
  if (patch.instalments_count !== undefined) dbPatch.instalments_count = patch.instalments_count;
  if (patch.thumbnail_url !== undefined) dbPatch.thumbnail_url = patch.thumbnail_url;
  if (patch.status !== undefined) dbPatch.status = patch.status === "Published" ? "published" : "draft";
  if (patch.category !== undefined) dbPatch.category = patch.category;
  if (patch.tag !== undefined) dbPatch.tag = patch.tag;
  if (patch.next_batch_date !== undefined) dbPatch.next_batch_date = patch.next_batch_date;
  if (patch.seats_left !== undefined) dbPatch.seats_left = patch.seats_left;
  if (patch.projects_count !== undefined) dbPatch.projects_count = patch.projects_count;
  if (patch.illustration !== undefined) dbPatch.illustration = patch.illustration;
  if (patch.topics !== undefined) dbPatch.topics = patch.topics;
  if (patch.schedule_summary !== undefined) dbPatch.schedule_summary = patch.schedule_summary;
  if (patch.instructor_id !== undefined && role === "admin") dbPatch.instructor_id = patch.instructor_id;

  const { data, error } = await db.from("courses").update(dbPatch).eq("id", courseId).select().single();
  if (error) throw new HttpError(400, "Could not update course.");
  return toCourseDTO(data);
}

export async function assignCourseInstructor(
  db: Db, courseId: string, instructorId: string
): Promise<CourseDTO> {
  const { data, error } = await db
    .from("courses").update({ instructor_id: instructorId }).eq("id", courseId).select().single();
  if (error || !data) throw new HttpError(404, "Course not found.");
  return toCourseDTO(data);
}

export async function toggleCourseStatus(db: Db, role: Role, userId: string, courseId: string): Promise<CourseDTO> {
  const course = await getCourseRow(db, courseId);
  if (role === "instructor" && course.instructor_id !== userId && course.created_by !== userId) {
    throw new HttpError(403, "Forbidden");
  }
  const next = course.status === "published" ? "draft" : "published";
  const { data, error } = await db.from("courses").update({ status: next }).eq("id", courseId).select().single();
  if (error) throw error;
  return toCourseDTO(data);
}

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------
export async function listModulesForCourse(db: Db, courseId: string): Promise<ModuleDTO[]> {
  const { data, error } = await db
    .from("modules").select("*").eq("course_id", courseId).order("position");
  if (error) throw error;
  return (data ?? []).map((m) => ({ id: m.id, course_id: m.course_id, title: m.title, order_index: m.position }));
}

export async function createModule(db: Db, role: Role, userId: string, courseId: string, title: string): Promise<ModuleDTO> {
  await assertCourseEditable(db, role, userId, courseId);
  const siblings = await listModulesForCourse(db, courseId);
  const { data, error } = await db.from("modules").insert({
    course_id: courseId, title, position: siblings.length + 1,
  }).select().single();
  if (error) throw new HttpError(500, "Could not create module.");
  await db.from("courses").update({ modules_count: siblings.length + 1 }).eq("id", courseId);
  return { id: data.id, course_id: data.course_id, title: data.title, order_index: data.position };
}

async function getModuleRow(db: Db, moduleId: string) {
  const { data, error } = await db.from("modules").select("*").eq("id", moduleId).single();
  if (error || !data) throw new HttpError(404, "Module not found.");
  return data;
}

export async function renameModule(db: Db, role: Role, userId: string, moduleId: string, title: string): Promise<ModuleDTO> {
  const mod = await getModuleRow(db, moduleId);
  await assertCourseEditable(db, role, userId, mod.course_id as string);
  const { data, error } = await db.from("modules").update({ title }).eq("id", moduleId).select().single();
  if (error) throw error;
  return { id: data.id, course_id: data.course_id, title: data.title, order_index: data.position };
}

export async function deleteModule(db: Db, role: Role, userId: string, moduleId: string): Promise<void> {
  const mod = await getModuleRow(db, moduleId);
  await assertCourseEditable(db, role, userId, mod.course_id as string);
  const { count } = await db.from("lessons").select("id", { count: "exact", head: true }).eq("module_id", moduleId);
  if ((count ?? 0) > 0) {
    throw new HttpError(409, `Module has ${count} lesson${count === 1 ? "" : "s"}. Move or delete them first.`);
  }
  await db.from("modules").delete().eq("id", moduleId);
  const remaining = await listModulesForCourse(db, mod.course_id as string);
  await Promise.all(remaining.map((m, i) =>
    db.from("modules").update({ position: i + 1 }).eq("id", m.id)));
  await db.from("courses").update({ modules_count: remaining.length }).eq("id", mod.course_id as string);
}

// Ordered-ids reorder — applied in one pass.
export async function reorderModules(
  db: Db, role: Role, userId: string, courseId: string, orderedIds: string[]
): Promise<void> {
  await assertCourseEditable(db, role, userId, courseId);
  const siblings = await listModulesForCourse(db, courseId);
  const ids = new Set(siblings.map((m) => m.id));
  const ordered = new Set(orderedIds);
  if (orderedIds.length !== ids.size || ordered.size !== ids.size || !orderedIds.every((id) => ids.has(id))) {
    throw new HttpError(400, "ordered_ids must contain each module id exactly once.");
  }
  await Promise.all(orderedIds.map((id, i) =>
    db.from("modules").update({ position: i + 1 }).eq("id", id)));
}

// ---------------------------------------------------------------------------
// Lessons
// ---------------------------------------------------------------------------
async function lessonsWithResources(db: Db, rows: Record<string, unknown>[]): Promise<LessonDTO[]> {
  const res = await resourcesFor(db, rows.map((r) => r.id as string));
  return rows.map((r) => toLessonDTO(r, res.get(r.id as string) ?? []));
}

// Scoped lesson list — students: published lessons of enrolled+published courses.
export async function listLessons(db: Db, role: Role, userId: string, courseId?: string): Promise<LessonDTO[]> {
  let q = db.from("lessons").select("*").order("position");
  if (courseId) q = q.eq("course_id", courseId);
  const { data, error } = await q;
  if (error) throw error;
  let rows = data ?? [];
  if (role === "student") {
    const { data: enr } = await db.from("enrollments").select("course_id").eq("student_id", userId);
    const courseIds = new Set((enr ?? []).map((e) => e.course_id));
    const { data: courses } = await db.from("courses").select("id").eq("status", "published").in("id", Array.from(courseIds));
    const publishedCourseIds = new Set((courses ?? []).map((c) => c.id));
    rows = rows.filter((l) => l.status === "published" && publishedCourseIds.has(l.course_id as string));
  } else if (role === "instructor") {
    const { data: courses } = await db.from("courses").select("id").or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
    const ids = new Set((courses ?? []).map((c) => c.id));
    rows = rows.filter((l) => ids.has(l.course_id as string));
  }
  return lessonsWithResources(db, rows);
}

// Viewer shell: enrolled students see draft rows as locked; instructors see all
// lessons of their courses; admin sees everything.
export async function listCourseLessonsForViewer(
  db: Db, role: Role, userId: string, courseId: string
): Promise<LessonDTO[]> {
  // Students get 404 for draft/unpublished courses — same non-enumerating
  // behavior as GET /courses/:id.
  if (role === "student") {
    const { data: c } = await db.from("courses").select("status").eq("id", courseId).maybeSingle();
    if (!c || c.status !== "published") throw new HttpError(404, "Course not found.");
  }
  let allowed = false;
  if (role === "admin") allowed = true;
  else if (role === "instructor") {
    const { data: c } = await db.from("courses").select("id").eq("id", courseId)
      .or(`instructor_id.eq.${userId},created_by.eq.${userId}`).maybeSingle();
    allowed = Boolean(c);
  } else {
    const { data: e } = await db.from("enrollments").select("id").eq("student_id", userId).eq("course_id", courseId).maybeSingle();
    allowed = Boolean(e);
  }
  if (!allowed) return [];
  const { data, error } = await db.from("lessons").select("*").eq("course_id", courseId).order("position");
  if (error) throw error;
  return lessonsWithResources(db, data ?? []);
}

// Single lesson — students get null-equivalent 404 unless published+enrolled.
export async function getLessonForStudent(db: Db, role: Role, userId: string, lessonId: string): Promise<LessonDTO> {
  const lesson = await getLessonRow(db, lessonId);
  if (role === "student") {
    if (lesson.status !== "published") throw new HttpError(404, "Lesson not found.");
    const { data: c } = await db.from("courses").select("status").eq("id", lesson.course_id as string).single();
    if (c?.status !== "published") throw new HttpError(404, "Lesson not found.");
    const { data: e } = await db.from("enrollments").select("id").eq("student_id", userId).eq("course_id", lesson.course_id as string).maybeSingle();
    if (!e) throw new HttpError(404, "Lesson not found.");
  } else if (role === "instructor") {
    await assertCourseEditable(db, role, userId, lesson.course_id as string);
  }
  const res = await resourcesFor(db, [lesson.id as string]);
  return toLessonDTO(lesson, res.get(lesson.id as string) ?? []);
}

export async function createLesson(db: Db, role: Role, userId: string, input: LessonCreateInput): Promise<LessonDTO> {
  await assertCourseEditable(db, role, userId, input.course_id);
  const { data: mod } = await db.from("modules").select("id").eq("id", input.module_id).eq("course_id", input.course_id).maybeSingle();
  if (!mod) throw new HttpError(400, "Module does not belong to this course.");
  const { count } = await db.from("lessons").select("id", { count: "exact", head: true }).eq("course_id", input.course_id);
  const { data: maxRow } = await db.from("lessons").select("lesson_number").eq("course_id", input.course_id).order("lesson_number", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db.from("lessons").insert({
    module_id: input.module_id,
    course_id: input.course_id,
    lesson_number: (maxRow?.lesson_number ?? 0) + 1,
    title: input.title,
    type: input.type === "Video" ? "video" : input.type === "Notes" ? "notes" : "code",
    duration_seconds: durationToSeconds(input.duration as string | number | undefined),
    position: (count ?? 0) + 1,
    video_source: input.video_source === "url" ? "url" : input.video_source === "file" ? "upload" : "none",
    video_url: input.video_url || "",
    overview: input.overview,
    due_label: input.due_label ?? null,
    status: input.status === "Published" ? "published" : "draft",
  }).select().single();
  if (error) throw new HttpError(500, "Could not create lesson.");
  return toLessonDTO(data);
}

export async function updateLesson(db: Db, role: Role, userId: string, lessonId: string, patch: LessonUpdateInput): Promise<LessonDTO> {
  const lesson = await assertLessonEditable(db, role, userId, lessonId);
  const dbPatch: Record<string, unknown> = {};
  if (patch.title !== undefined) dbPatch.title = patch.title;
  if (patch.type !== undefined) dbPatch.type = patch.type === "Video" ? "video" : patch.type === "Notes" ? "notes" : "code";
  if (patch.duration !== undefined) dbPatch.duration_seconds = durationToSeconds(patch.duration);
  if (patch.overview !== undefined) dbPatch.overview = patch.overview;
  if (patch.due_label !== undefined) dbPatch.due_label = patch.due_label;
  if (patch.status !== undefined) dbPatch.status = patch.status === "Published" ? "published" : "draft";
  if (patch.video_url !== undefined) dbPatch.video_url = patch.video_url;
  if (patch.video_source !== undefined) {
    dbPatch.video_source = patch.video_source === "url" ? "url" : patch.video_source === "file" ? "upload" : "none";
  }
  if (patch.module_id !== undefined) {
    const { data: mod } = await db.from("modules").select("id").eq("id", patch.module_id).eq("course_id", lesson.course_id as string).maybeSingle();
    if (!mod) throw new HttpError(400, "Module does not belong to this course.");
    dbPatch.module_id = patch.module_id;
  }
  const { data, error } = await db.from("lessons").update(dbPatch).eq("id", lessonId).select().single();
  if (error) throw new HttpError(400, "Could not update lesson.");
  const res = await resourcesFor(db, [lessonId]);
  return toLessonDTO(data, res.get(lessonId) ?? []);
}

export async function deleteLesson(db: Db, role: Role, userId: string, lessonId: string): Promise<void> {
  const lesson = await assertLessonEditable(db, role, userId, lessonId);
  await db.from("lessons").delete().eq("id", lessonId);
  const { data: rest } = await db.from("lessons").select("id").eq("course_id", lesson.course_id as string).order("position");
  await Promise.all((rest ?? []).map((l, i) =>
    db.from("lessons").update({ position: i + 1, lesson_number: i + 1 }).eq("id", l.id)));
}

// Ordered-ids reorder within a module (or whole course when module_id omitted).
export async function reorderLessons(
  db: Db, role: Role, userId: string, courseId: string, orderedIds: string[], moduleId?: string
): Promise<void> {
  await assertCourseEditable(db, role, userId, courseId);
  let q = db.from("lessons").select("id, module_id").eq("course_id", courseId);
  if (moduleId) q = q.eq("module_id", moduleId);
  const { data: siblings } = await q;
  const ids = new Set((siblings ?? []).map((l) => l.id));
  const ordered = new Set(orderedIds);
  if (orderedIds.length !== ids.size || ordered.size !== ids.size || !orderedIds.every((id) => ids.has(id))) {
    throw new HttpError(400, "ordered_ids must contain each lesson id exactly once.");
  }
  await Promise.all(orderedIds.map((id, i) =>
    db.from("lessons").update({ position: i + 1, lesson_number: i + 1 }).eq("id", id)));
}

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------
const FILE_TYPE_MAP: Record<string, ResourceDTO["file_type"]> = {
  pdf: "PDF", docx: "DOCX", pptx: "PPTX", zip: "ZIP",
};

export async function attachResource(
  db: Db, role: Role, userId: string,
  lessonId: string, label: string, fileType: string, sizeBytes: number, storagePath: string | null
): Promise<ResourceDTO> {
  await assertLessonEditable(db, role, userId, lessonId);
  const { data, error } = await db.from("lesson_resources").insert({
    lesson_id: lessonId, label, file_type: FILE_TYPE_MAP[fileType] ?? "PDF",
    size_bytes: sizeBytes, storage_path: storagePath,
  }).select().single();
  if (error) throw new HttpError(500, "Could not attach resource.");
  return {
    id: data.id, label: data.label, file_type: data.file_type,
    size: formatBytes(Number(data.size_bytes ?? 0)), storage_path: data.storage_path ?? undefined,
  };
}

export async function removeResource(db: Db, role: Role, userId: string, lessonId: string, resourceId: string): Promise<void> {
  const lesson = await assertLessonEditable(db, role, userId, lessonId);
  void lesson;
  const { data, error } = await db.from("lesson_resources").delete()
    .eq("id", resourceId).eq("lesson_id", lessonId).select("id");
  if (error) throw error;
  if (!data?.length) throw new HttpError(404, "Resource not found.");
}

// Signed URL for a lesson video file (student must be enrolled + published).
export async function lessonVideoSignedUrl(db: Db, role: Role, userId: string, lessonId: string): Promise<{ url: string }> {
  const lesson = await getLessonForStudent(db, role, userId, lessonId);
  if (lesson.video_source !== "file") throw new HttpError(400, "This lesson has no uploaded video.");
  const { data: row } = await db.from("lessons").select("storage_path").eq("id", lessonId).single();
  if (!row?.storage_path) throw new HttpError(404, "Video file not found.");
  const url = await objectUrl("lesson-videos", row.storage_path as string, { signed: true, expiresIn: 60 });
  return { url };
}

export async function resourceSignedUrl(db: Db, role: Role, userId: string, lessonId: string, resourceId: string): Promise<{ url: string }> {
  await getLessonForStudent(db, role, userId, lessonId);
  const { data: res } = await db.from("lesson_resources").select("storage_path").eq("id", resourceId).eq("lesson_id", lessonId).maybeSingle();
  if (!res?.storage_path) throw new HttpError(404, "Resource file not found.");
  const url = await objectUrl("lesson-resources", res.storage_path as string, { signed: true, expiresIn: 60 });
  return { url };
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------
export async function listLessonProgress(db: Db, role: Role, userId: string): Promise<ProgressDTO[]> {
  let q = db.from("lesson_progress").select("*");
  if (role === "student") q = q.eq("student_id", userId);
  else if (role === "instructor") {
    const { data: batches } = await db.from("batches").select("id").eq("instructor_id", userId);
    const { data: courses } = await db.from("courses").select("id").or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
    const { data: enr } = await db.from("enrollments").select("student_id")
      .or(`batch_id.in.(${(batches ?? []).map((b) => b.id).join(",") || "00000000-0000-0000-0000-000000000000"}),course_id.in.(${(courses ?? []).map((c) => c.id).join(",") || "00000000-0000-0000-0000-000000000000"})`);
    const ids = Array.from(new Set((enr ?? []).map((e) => e.student_id)));
    if (!ids.length) return [];
    q = q.in("student_id", ids);
  }
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((p) => ({
    id: p.id, student_id: p.student_id, lesson_id: p.lesson_id,
    status: p.status as ProgressDTO["status"],
    completed_at: p.completed_at ? displayDate(p.completed_at as string) : undefined,
  }));
}

export async function markLessonComplete(
  db: Db, userId: string, lessonId: string
): Promise<{ progress: ProgressDTO; enrollment?: EnrollmentProgressDTO }> {
  // getLessonForStudent enforces published+enrolled for students
  const lesson = await getLessonForStudent(db, "student", userId, lessonId);

  const { data: existing } = await db.from("lesson_progress").select("*")
    .eq("student_id", userId).eq("lesson_id", lessonId).maybeSingle();
  // Upsert instead of insert-then-update: two concurrent completion requests
  // for the same previously-uncompleted lesson must be idempotent, not 500 on
  // the (student_id, lesson_id) unique constraint.
  const { data: lp, error: lpErr } = await db.from("lesson_progress").upsert({
    student_id: userId,
    lesson_id: lessonId,
    status: "completed",
    completed_at: existing?.completed_at ?? new Date().toISOString(),
  }, { onConflict: "student_id,lesson_id" }).select().single();
  if (lpErr || !lp) throw new HttpError(500, "Could not update progress.");

  // Recompute enrollment counters against the course's published lessons.
  const { data: courseLessons } = await db.from("lessons").select("id")
    .eq("course_id", lesson.course_id).eq("status", "published");
  const lessonIds = (courseLessons ?? []).map((l) => l.id as string);
  const total = lessonIds.length;
  const { data: enr } = await db.from("enrollments").select("*")
    .eq("student_id", userId).eq("course_id", lesson.course_id).maybeSingle();
  let enrollment: EnrollmentProgressDTO | undefined;
  if (enr) {
    const { count } = await db.from("lesson_progress").select("id", { count: "exact", head: true })
      .eq("student_id", userId).eq("status", "completed")
      .in("lesson_id", lessonIds.length ? lessonIds : ["00000000-0000-0000-0000-000000000000"]);
    const lessonsCompleted = count ?? 0;
    const { data: updated, error: enrErr } = await serviceClient.from("enrollments").update({
      lessons_completed: lessonsCompleted,
      lessons_total: total,
      progress_pct: total > 0 ? Math.round((lessonsCompleted / total) * 100) : 0,
    }).eq("id", enr.id).select().single();
    if (enrErr || !updated) throw new HttpError(500, "Could not update enrolment progress.");
    enrollment = {
      id: updated.id, student_id: updated.student_id, batch_id: updated.batch_id,
      course_id: updated.course_id, enrolled_at: displayDate(updated.enrolled_at as string),
      progress_pct: updated.progress_pct, lessons_completed: updated.lessons_completed,
      lessons_total: updated.lessons_total, level: toTitle(updated.level as string),
      attendance_pct: updated.attendance_pct,
    };
  }

  // Certificate auto-issue check after lesson completion
  await maybeIssueCertificate(userId, lesson.course_id as string);

  return {
    progress: {
      id: lp.id, student_id: lp.student_id, lesson_id: lp.lesson_id,
      status: lp.status as ProgressDTO["status"],
      completed_at: lp.completed_at ? displayDate(lp.completed_at as string) : undefined,
    },
    enrollment,
  };
}
