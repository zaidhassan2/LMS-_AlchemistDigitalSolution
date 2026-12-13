import { z } from "zod";

// Mirrors /lib/validation/lessons.ts + course form inputs.

const httpsUrl = z
  .string()
  .trim()
  .url("Enter a valid URL.")
  .refine((v) => v.startsWith("https://"), { message: "Link must use https://" });

const videoUrl = z
  .string()
  .trim()
  .min(1, "Paste a YouTube or Vimeo URL.")
  .refine((v) => {
    try {
      const u = new URL(v);
      if (u.protocol !== "https:") return false;
      const h = u.hostname.replace(/^www\./, "");
      return (
        h === "youtube.com" || h === "m.youtube.com" || h === "youtu.be" ||
        h === "vimeo.com" || h === "player.vimeo.com"
      );
    } catch {
      return false;
    }
  }, { message: "Only https YouTube or Vimeo links are supported." });

export const courseCreateSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(140),
  category: z.enum(["Development", "Design", "Data", "Security"]),
  description: z.string().trim().max(4000).default(""),
  duration_label: z.string().trim().max(40).default(""),
  fee_pkr: z.coerce.number().int().min(0).max(10_000_000).default(0),
  instalments_count: z.coerce.number().int().min(1).max(12).default(1),
  thumbnail_url: z.string().trim().optional(),
});
export type CourseCreateInput = z.infer<typeof courseCreateSchema>;

export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(4000).optional(),
  duration_label: z.string().trim().max(40).optional(),
  fee_pkr: z.coerce.number().int().min(0).max(10_000_000).optional(),
  instalments_count: z.coerce.number().int().min(1).max(12).optional(),
  thumbnail_url: z.string().trim().optional(),
  status: z.enum(["Draft", "Published"]).optional(),
  instructor_id: z.string().uuid().optional(),
  category: z.enum(["Development", "Design", "Data", "Security"]).optional(),
  tag: z.string().trim().max(60).optional(),
  next_batch_date: z.string().trim().max(40).optional(),
  seats_left: z.coerce.number().int().min(0).optional(),
  projects_count: z.coerce.number().int().min(0).optional(),
  illustration: z.string().trim().max(40).optional(),
  topics: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  schedule_summary: z.string().trim().max(120).optional(),
});
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;

export const assignInstructorSchema = z.object({ instructor_id: z.string().uuid() });

export const moduleCreateSchema = z.object({
  course_id: z.string().uuid(),
  title: z.string().trim().min(3, "Module title is required.").max(120),
});
export const moduleUpdateSchema = z.object({
  title: z.string().trim().min(3).max(120),
});
export const reorderSchema = z.object({
  ordered_ids: z.array(z.string().uuid()).min(1).max(200),
});
export const moduleIdParams = z.object({ moduleId: z.string().uuid() });
export const lessonIdParams = z.object({ lessonId: z.string().uuid() });
export const resourceIdParams = z.object({ lessonId: z.string().uuid(), resourceId: z.string().uuid() });
export const courseIdParams = z.object({ courseId: z.string().uuid() });

// duration arrives as "38 min"/"1h 20m" from the UI or raw minutes; store seconds.
export function durationToSeconds(input: string | number | undefined): number {
  if (typeof input === "number" && Number.isFinite(input)) return Math.round(input * 60);
  if (!input) return 1800;
  const s = String(input).toLowerCase();
  const hm = /(\d+)\s*h/.exec(s);
  const mm = /(\d+)\s*m/.exec(s);
  if (hm || mm) {
    const secs = (hm ? Number(hm[1]) * 3600 : 0) + (mm ? Number(mm[1]) * 60 : 0);
    return secs > 0 ? secs : 1800;
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 60) : 1800;
}

export const lessonCreateSchema = z.object({
  module_id: z.string().uuid(),
  course_id: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  type: z.enum(["Video", "Notes", "Code"]),
  duration: z.union([z.string().trim().max(30), z.number()]).optional(),
  video_source: z.enum(["file", "url", "none"]).default("none"),
  video_url: z.string().trim().default(""),
  overview: z.string().trim().max(1000).default(""),
  status: z.enum(["Draft", "Published"]).default("Draft"),
  due_label: z.string().trim().max(40).optional(),
});
export type LessonCreateInput = z.infer<typeof lessonCreateSchema>;

// Never build this with lessonCreateSchema.partial(): Zod keeps `.default()`
// values for omitted keys, so PATCH {title} would silently reset status to
// Draft and wipe overview/video fields. Update fields are optional with no
// defaults.
export const lessonUpdateSchema = z.object({
  module_id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(120).optional(),
  type: z.enum(["Video", "Notes", "Code"]).optional(),
  duration: z.union([z.string().trim().max(30), z.number()]).optional(),
  video_source: z.enum(["file", "url", "none"]).optional(),
  video_url: z.string().trim().optional(),
  overview: z.string().trim().max(1000).optional(),
  status: z.enum(["Draft", "Published"]).optional(),
  due_label: z.string().trim().max(40).optional(),
});
export type LessonUpdateInput = z.infer<typeof lessonUpdateSchema>;

export const videoUrlField = videoUrl;
export const httpsLink = httpsUrl;
