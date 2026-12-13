import { Response } from "express";
import { randomUUID } from "crypto";
import path from "path";
import type { AuthedRequest } from "../middleware/auth";
import { HttpError, parseBody, parseParams, parseQuery } from "../middleware/auth";
import * as svc from "../services/content";
import { putObject, objectUrl, sanitizeFilename, type Bucket } from "../services/storage";
import {
  courseCreateSchema, courseUpdateSchema, assignInstructorSchema,
  moduleCreateSchema, moduleUpdateSchema, reorderSchema,
  moduleIdParams, lessonIdParams, resourceIdParams, courseIdParams,
  lessonCreateSchema, lessonUpdateSchema,
} from "../validation/content";
import { listQuerySchema } from "../validation/schemas";
import type { CourseDTO, LessonDTO } from "../services/content";

const ok = (res: Response, data: unknown, status = 200) => res.status(status).json({ data, error: null });

// ── Courses ───────────────────────────────────────────────────────────────
export async function listCourses(req: AuthedRequest, res: Response) {
  ok(res, await svc.listCourses(req.db, req.role, req.userId));
}
export async function listCoursesPicker(req: AuthedRequest, res: Response) {
  ok(res, await svc.listAllCoursesForPicker(req.db, req.role, req.userId));
}
export async function getCourse(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  ok(res, await svc.getCourse(req.db, req.role, req.userId, courseId));
}
export async function createCourse(req: AuthedRequest, res: Response) {
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  const input = parseBody(courseCreateSchema, req.body);
  ok(res, await svc.createCourse(req.db, req.userId, input), 201);
}
export async function updateCourse(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  const input = parseBody(courseUpdateSchema, req.body);
  ok(res, await svc.updateCourse(req.db, req.role, req.userId, courseId, input));
}
export async function toggleCourse(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  ok(res, await svc.toggleCourseStatus(req.db, req.role, req.userId, courseId));
}
export async function assignInstructor(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  const { instructor_id } = parseBody(assignInstructorSchema, req.body);
  ok(res, await svc.assignCourseInstructor(req.db, courseId, instructor_id));
}

// ── Modules ───────────────────────────────────────────────────────────────
export async function listModules(req: AuthedRequest, res: Response) {
  parseQuery(listQuerySchema, req.query);
  const courseId = (req.query.course_id as string) || undefined;
  if (courseId) {
    parseParams(courseIdParams, { courseId });
    ok(res, await svc.listModulesForCourse(req.db, courseId));
    return;
  }
  // All modules visible to the caller's scope — used by builders.
  const courses = await svc.listCourses(req.db, req.role, req.userId);
  const all = await Promise.all(courses.map((c) => svc.listModulesForCourse(req.db, c.id)));
  ok(res, all.flat());
}
export async function createModule(req: AuthedRequest, res: Response) {
  const input = parseBody(moduleCreateSchema, req.body);
  ok(res, await svc.createModule(req.db, req.role, req.userId, input.course_id, input.title), 201);
}
export async function renameModule(req: AuthedRequest, res: Response) {
  const { moduleId } = parseParams(moduleIdParams, req.params);
  const { title } = parseBody(moduleUpdateSchema, req.body);
  ok(res, await svc.renameModule(req.db, req.role, req.userId, moduleId, title));
}
export async function deleteModule(req: AuthedRequest, res: Response) {
  const { moduleId } = parseParams(moduleIdParams, req.params);
  await svc.deleteModule(req.db, req.role, req.userId, moduleId);
  ok(res, { ok: true });
}
export async function reorderModules(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  const { ordered_ids } = parseBody(reorderSchema, req.body);
  await svc.reorderModules(req.db, req.role, req.userId, courseId, ordered_ids);
  ok(res, { ok: true });
}

// ── Lessons ───────────────────────────────────────────────────────────────
export async function listLessons(req: AuthedRequest, res: Response) {
  const courseId = (req.query.course_id as string) || undefined;
  if (courseId) parseParams(courseIdParams, { courseId });
  ok(res, await svc.listLessons(req.db, req.role, req.userId, courseId));
}
export async function listCourseLessons(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  ok(res, await svc.listCourseLessonsForViewer(req.db, req.role, req.userId, courseId));
}
export async function getLesson(req: AuthedRequest, res: Response) {
  const { lessonId } = parseParams(lessonIdParams, req.params);
  ok(res, await svc.getLessonForStudent(req.db, req.role, req.userId, lessonId));
}
export async function createLesson(req: AuthedRequest, res: Response) {
  const input = parseBody(lessonCreateSchema, req.body);
  ok(res, await svc.createLesson(req.db, req.role, req.userId, input), 201);
}
export async function updateLesson(req: AuthedRequest, res: Response) {
  const { lessonId } = parseParams(lessonIdParams, req.params);
  const input = parseBody(lessonUpdateSchema, req.body);
  ok(res, await svc.updateLesson(req.db, req.role, req.userId, lessonId, input));
}
export async function deleteLesson(req: AuthedRequest, res: Response) {
  const { lessonId } = parseParams(lessonIdParams, req.params);
  await svc.deleteLesson(req.db, req.role, req.userId, lessonId);
  ok(res, { ok: true });
}
export async function reorderLessons(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  const { ordered_ids } = parseBody(reorderSchema, req.body);
  const moduleId = (req.query.module_id as string) || undefined;
  await svc.reorderLessons(req.db, req.role, req.userId, courseId, ordered_ids, moduleId);
  ok(res, { ok: true });
}

// ── Uploads ───────────────────────────────────────────────────────────────
function requireFile(req: AuthedRequest): Express.Multer.File {
  const f = (req as unknown as { file?: Express.Multer.File }).file;
  if (!f) throw new HttpError(400, "No file uploaded.");
  return f;
}

export async function uploadThumbnail(req: AuthedRequest, res: Response) {
  const { courseId } = parseParams(courseIdParams, req.params);
  // Authorize before writing to storage, otherwise a cross-tenant upload
  // could leave an orphan object on disk even though the API later 403s.
  await svc.assertCourseEditable(req.db, req.role, req.userId, courseId);
  const file = requireFile(req);
  const { base, ext } = sanitizeFilename(file.originalname);
  void base;
  const objectPath = `${courseId}/${randomUUID()}${ext}`;
  await putObject(req.db, "thumbnails", objectPath, file.buffer, file.mimetype);
  const url = await objectUrl("thumbnails", objectPath, { signed: false });
  // Persist the public URL on the course (editor permission re-checked).
  await svc.updateCourse(req.db, req.role, req.userId, courseId, { thumbnail_url: url });
  ok(res, { url }, 201);
}

export async function uploadLessonVideo(req: AuthedRequest, res: Response) {
  if (req.role === "student") throw new HttpError(403, "Forbidden");
  const { lessonId } = parseParams(lessonIdParams, req.params);
  const file = requireFile(req);
  // Ownership check: instructor must own the course; admin always allowed.
  await svc.getLessonForStudent(req.db, req.role, req.userId, lessonId);
  const { ext } = sanitizeFilename(file.originalname);
  const objectPath = `${lessonId}/${randomUUID()}${ext}`;
  await putObject(req.db, "lesson-videos", objectPath, file.buffer, file.mimetype);
  // Mark the lesson as file-sourced and store the path (never expose it raw).
  await req.db.from("lessons").update({ video_source: "upload", storage_path: objectPath }).eq("id", lessonId);
  const lessonDto = await svc.getLessonForStudent(req.db, req.role, req.userId, lessonId);
  ok(res, lessonDto);
}

export async function uploadResource(req: AuthedRequest, res: Response) {
  const { lessonId } = parseParams(lessonIdParams, req.params);
  // Ownership check BEFORE putObject — attachResource would only reject after
  // the file had already been written.
  await svc.getLessonForStudent(req.db, req.role, req.userId, lessonId);
  const file = requireFile(req);
  const label = (req.body?.label as string) || file.originalname;
  const { ext } = sanitizeFilename(file.originalname);
  const objectPath = `${lessonId}/${randomUUID()}${ext}`;
  await putObject(req.db, "lesson-resources", objectPath, file.buffer, file.mimetype);
  const fileType = ext.replace(".", "").toUpperCase();
  const dto = await svc.attachResource(
    req.db, req.role, req.userId, lessonId,
    String(label).slice(0, 120), fileType, file.size, objectPath
  );
  ok(res, dto, 201);
}

export async function removeResource(req: AuthedRequest, res: Response) {
  const { lessonId, resourceId } = parseParams(resourceIdParams, req.params);
  await svc.removeResource(req.db, req.role, req.userId, lessonId, resourceId);
  ok(res, { ok: true });
}

// ── Signed URLs ───────────────────────────────────────────────────────────
export async function lessonVideoUrl(req: AuthedRequest, res: Response) {
  const { lessonId } = parseParams(lessonIdParams, req.params);
  ok(res, await svc.lessonVideoSignedUrl(req.db, req.role, req.userId, lessonId));
}
export async function resourceUrl(req: AuthedRequest, res: Response) {
  const { lessonId, resourceId } = parseParams(resourceIdParams, req.params);
  ok(res, await svc.resourceSignedUrl(req.db, req.role, req.userId, lessonId, resourceId));
}

// ── Progress ──────────────────────────────────────────────────────────────
export async function listProgress(req: AuthedRequest, res: Response) {
  ok(res, await svc.listLessonProgress(req.db, req.role, req.userId));
}
export async function completeLesson(req: AuthedRequest, res: Response) {
  if (req.role !== "student") throw new HttpError(403, "Forbidden");
  const { lessonId } = parseParams(lessonIdParams, req.params);
  ok(res, await svc.markLessonComplete(req.db, req.userId, lessonId));
}

export async function publicCatalog(_req: AuthedRequest, res: Response) {
  const { getPublicCatalog } = await import("../services/publicCatalog");
  // Public marketing data — safe to cache at the CDN edge briefly.
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.json({ data: await getPublicCatalog(), error: null });
}
