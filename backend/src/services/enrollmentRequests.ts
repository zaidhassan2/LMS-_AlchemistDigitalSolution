import type { SupabaseClient } from "@supabase/supabase-js";
import { HttpError, type Role } from "../middleware/auth";
import { serviceClient } from "../lib/supabase";

type Db = SupabaseClient;

// ── Types ──────────────────────────────────────────────────────────────────
export interface CatalogBatchDTO {
  id: string;
  name: string;
  start_date: string | null;
  timing: string;
  capacity: number;
  seats_left: number;
}
export interface CatalogCourseDTO {
  id: string;
  slug: string;
  title: string;
  category: string;
  tag: string;
  description: string;
  duration_label: string;
  fee_pkr: number;
  instalments_count: number;
  modules_count: number;
  batches: CatalogBatchDTO[];
  enrolled: boolean;
  pending_request: boolean;
}
export interface EnrollmentRequestDTO {
  id: string;
  student_id: string;
  student_name?: string;
  course_id: string;
  course_title?: string;
  batch_id: string;
  batch_name?: string;
  fee_plan: "full" | "installment";
  note: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  rejection_reason: string | null;
  created_at: string;
}

const REQUEST_COLS =
  "id, student_id, course_id, batch_id, fee_plan, note, status, rejection_reason, created_at";

// ── Student catalog ────────────────────────────────────────────────────────
// Published courses with their active batches, seats left, and the caller's
// own enrolled/pending flags.
export async function studentCatalog(db: Db, userId: string): Promise<CatalogCourseDTO[]> {
  const [{ data: courses }, { data: batches }, { data: enr }, { data: reqs }] =
    await Promise.all([
      db.from("courses").select("id, slug, title, category, tag, description, duration_label, fee_pkr, instalments_count, modules_count")
        .eq("status", "published").order("created_at", { ascending: false }),
      db.from("batches").select("id, name, course_id, start_date, timing, capacity, student_count")
        .eq("is_active", true),
      db.from("enrollments").select("course_id").eq("student_id", userId),
      db.from("enrollment_requests").select("course_id").eq("student_id", userId).eq("status", "pending"),
    ]);

  const enrolledIds = new Set((enr ?? []).map((e) => e.course_id as string));
  const pendingIds = new Set((reqs ?? []).map((r) => r.course_id as string));
  const batchesByCourse = new Map<string, CatalogBatchDTO[]>();
  for (const b of batches ?? []) {
    const cid = b.course_id as string;
    const list = batchesByCourse.get(cid) ?? [];
    list.push({
      id: b.id as string,
      name: b.name as string,
      start_date: (b.start_date as string | null) ?? null,
      timing: (b.timing as string) ?? "",
      capacity: (b.capacity as number) ?? 0,
      seats_left: Math.max(0, ((b.capacity as number) ?? 0) - ((b.student_count as number) ?? 0)),
    });
    batchesByCourse.set(cid, list);
  }

  return (courses ?? []).map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    title: c.title as string,
    category: c.category as string,
    tag: c.tag as string,
    description: c.description as string,
    duration_label: c.duration_label as string,
    fee_pkr: (c.fee_pkr as number) ?? 0,
    instalments_count: (c.instalments_count as number) ?? 1,
    modules_count: (c.modules_count as number) ?? 0,
    batches: batchesByCourse.get(c.id as string) ?? [],
    enrolled: enrolledIds.has(c.id as string),
    pending_request: pendingIds.has(c.id as string),
  }));
}

// ── Student requests ───────────────────────────────────────────────────────
const MAX_PENDING = 3;

export async function createEnrollmentRequest(
  db: Db,
  userId: string,
  input: { course_id: string; batch_id: string; fee_plan: "full" | "installment"; note?: string }
): Promise<EnrollmentRequestDTO> {
  const [{ data: course }, { data: batch }] = await Promise.all([
    db.from("courses").select("id, status").eq("id", input.course_id).maybeSingle(),
    db.from("batches").select("id, course_id, is_active, capacity, student_count").eq("id", input.batch_id).maybeSingle(),
  ]);
  if (!course || course.status !== "published") {
    throw new HttpError(404, "Course not found.");
  }
  if (!batch || batch.course_id !== input.course_id || !batch.is_active) {
    throw new HttpError(400, "Batch does not belong to this course or is inactive.");
  }
  if (((batch.student_count as number) ?? 0) >= ((batch.capacity as number) ?? 0)) {
    throw new HttpError(409, "This batch is full.");
  }

  const { data: enr } = await db.from("enrollments").select("id")
    .eq("student_id", userId).eq("course_id", input.course_id).maybeSingle();
  if (enr) throw new HttpError(409, "You are already enrolled in this course.");

  const { data: existing } = await db.from("enrollment_requests").select("id, status")
    .eq("student_id", userId).eq("course_id", input.course_id);
  if ((existing ?? []).some((r) => r.status === "pending")) {
    throw new HttpError(409, "You already have a pending request for this course.");
  }

  const { count: pendingCount } = await db.from("enrollment_requests")
    .select("id", { count: "exact", head: true })
    .eq("student_id", userId).eq("status", "pending");
  if ((pendingCount ?? 0) >= MAX_PENDING) {
    throw new HttpError(429, `You can have at most ${MAX_PENDING} pending enrolment requests.`);
  }

  // Writes go through the service client — authenticated users have no
  // INSERT policy on enrollment_requests.
  const { data, error } = await serviceClient.from("enrollment_requests").insert({
    student_id: userId,
    course_id: input.course_id,
    batch_id: input.batch_id,
    fee_plan: input.fee_plan,
    note: (input.note ?? "").trim().slice(0, 300),
  }).select(REQUEST_COLS).single();
  if (error) {
    if (String(error.code) === "23505") {
      throw new HttpError(409, "You already have a pending request for this course.");
    }
    throw new HttpError(500, "Could not submit the enrolment request.");
  }
  return toRequestDTO(data);
}

function toRequestDTO(
  row: Record<string, unknown>,
  names?: { student?: string; course?: string; batch?: string }
): EnrollmentRequestDTO {
  return {
    id: row.id as string,
    student_id: row.student_id as string,
    student_name: names?.student,
    course_id: row.course_id as string,
    course_title: names?.course,
    batch_id: row.batch_id as string,
    batch_name: names?.batch,
    fee_plan: row.fee_plan as "full" | "installment",
    note: (row.note as string) ?? "",
    status: row.status as EnrollmentRequestDTO["status"],
    rejection_reason: (row.rejection_reason as string | null) ?? null,
    created_at: row.created_at as string,
  };
}

async function hydrateNames(rows: Record<string, unknown>[]): Promise<EnrollmentRequestDTO[]> {
  if (!rows.length) return [];
  const studentIds = Array.from(new Set(rows.map((r) => r.student_id as string)));
  const courseIds = Array.from(new Set(rows.map((r) => r.course_id as string)));
  const batchIds = Array.from(new Set(rows.map((r) => r.batch_id as string)));
  const [{ data: profs }, { data: courses }, { data: batches }] = await Promise.all([
    serviceClient.from("profiles").select("id, full_name").in("id", studentIds),
    serviceClient.from("courses").select("id, title").in("id", courseIds),
    serviceClient.from("batches").select("id, name").in("id", batchIds),
  ]);
  const sMap = new Map((profs ?? []).map((p) => [p.id as string, p.full_name as string]));
  const cMap = new Map((courses ?? []).map((c) => [c.id as string, c.title as string]));
  const bMap = new Map((batches ?? []).map((b) => [b.id as string, b.name as string]));
  return rows.map((r) =>
    toRequestDTO(r, {
      student: sMap.get(r.student_id as string),
      course: cMap.get(r.course_id as string),
      batch: bMap.get(r.batch_id as string),
    })
  );
}

export async function listMyEnrollmentRequests(db: Db, userId: string): Promise<EnrollmentRequestDTO[]> {
  const { data, error } = await db.from("enrollment_requests").select(REQUEST_COLS)
    .eq("student_id", userId).order("created_at", { ascending: false });
  if (error) throw new HttpError(500, "Could not load your requests.");
  // Own rows — hydrate course/batch names only (student name is the caller).
  const rows = (data ?? []) as Record<string, unknown>[];
  if (!rows.length) return [];
  const courseIds = Array.from(new Set(rows.map((r) => r.course_id as string)));
  const batchIds = Array.from(new Set(rows.map((r) => r.batch_id as string)));
  const [{ data: courses }, { data: batches }] = await Promise.all([
    serviceClient.from("courses").select("id, title").in("id", courseIds),
    serviceClient.from("batches").select("id, name").in("id", batchIds),
  ]);
  const cMap = new Map((courses ?? []).map((c) => [c.id as string, c.title as string]));
  const bMap = new Map((batches ?? []).map((b) => [b.id as string, b.name as string]));
  return rows.map((r) =>
    toRequestDTO(r, {
      course: cMap.get(r.course_id as string),
      batch: bMap.get(r.batch_id as string),
    })
  );
}

export async function cancelEnrollmentRequest(
  db: Db, userId: string, requestId: string
): Promise<EnrollmentRequestDTO> {
  const { data: req } = await db.from("enrollment_requests").select("id, status")
    .eq("id", requestId).eq("student_id", userId).maybeSingle();
  if (!req) throw new HttpError(404, "Request not found.");
  if (req.status !== "pending") {
    throw new HttpError(409, `This request is already ${req.status}.`);
  }
  const { data, error } = await serviceClient.from("enrollment_requests")
    .update({ status: "cancelled" })
    .eq("id", requestId).eq("student_id", userId).eq("status", "pending")
    .select(REQUEST_COLS).single();
  if (error || !data) throw new HttpError(500, "Could not cancel the request.");
  return toRequestDTO(data as Record<string, unknown>);
}

// ── Admin review ───────────────────────────────────────────────────────────
export async function listEnrollmentRequests(
  db: Db, status: "pending" | "rejected" | "approved" | "all" = "pending"
): Promise<EnrollmentRequestDTO[]> {
  let q = db.from("enrollment_requests").select(REQUEST_COLS)
    .order("created_at", { ascending: true });
  if (status !== "all") q = q.eq("status", status);
  const { data, error } = await q;
  if (error) throw new HttpError(500, "Could not load enrolment requests.");
  return hydrateNames((data ?? []) as Record<string, unknown>[]);
}

export async function getEnrollmentRequestForEmail(
  requestId: string
): Promise<{ email: string; name: string; course_title: string; batch_name: string; fee_plan: string; course_id: string } | null> {
  const { data: req } = await serviceClient.from("enrollment_requests")
    .select("student_id, course_id, batch_id, fee_plan")
    .eq("id", requestId).maybeSingle();
  if (!req) return null;
  const [{ data: prof }, { data: course }, { data: batch }] = await Promise.all([
    serviceClient.from("profiles").select("full_name, email").eq("id", req.student_id as string).maybeSingle(),
    serviceClient.from("courses").select("title, fee_pkr").eq("id", req.course_id as string).maybeSingle(),
    serviceClient.from("batches").select("name").eq("id", req.batch_id as string).maybeSingle(),
  ]);
  return {
    email: (prof?.email as string) ?? "",
    name: (prof?.full_name as string) ?? "",
    course_title: (course?.title as string) ?? "",
    batch_name: (batch?.name as string) ?? "",
    fee_plan: (req.fee_plan as string) ?? "full",
    course_id: req.course_id as string,
  };
}

export async function approveEnrollmentRequest(
  requestId: string, adminId: string
): Promise<void> {
  const { error } = await serviceClient.rpc("approve_enrollment_request", {
    p_request_id: requestId,
    p_admin: adminId,
  });
  if (error) {
    const msg = String(error.message ?? "");
    if (msg.includes("BATCH_FULL")) throw new HttpError(409, "This batch is now full.");
    if (msg.includes("ALREADY_ENROLLED")) throw new HttpError(409, "The student is already enrolled in this course.");
    if (msg.includes("NOT_PENDING")) throw new HttpError(409, "This request was already reviewed.");
    if (msg.includes("REQUEST_NOT_FOUND")) throw new HttpError(404, "Request not found.");
    if (msg.includes("BATCH_INVALID") || msg.includes("COURSE_INVALID")) {
      throw new HttpError(409, "The batch or course is no longer available.");
    }
    throw new HttpError(500, "Could not approve the enrolment request.");
  }
}

export async function rejectEnrollmentRequest(
  db: Db, requestId: string, adminId: string, reason?: string
): Promise<void> {
  const { data: req } = await db.from("enrollment_requests").select("status")
    .eq("id", requestId).maybeSingle();
  if (!req) throw new HttpError(404, "Request not found.");
  if (req.status !== "pending") {
    throw new HttpError(409, `This request is already ${req.status}.`);
  }
  const { error } = await serviceClient.from("enrollment_requests")
    .update({
      status: "rejected",
      rejection_reason: reason ?? null,
      reviewed_by: adminId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId).eq("status", "pending");
  if (error) throw new HttpError(500, "Could not reject the request.");
}

// ── Payment instructions (academy_settings) ────────────────────────────────
export async function getPaymentInstructions(db: Db): Promise<string> {
  const { data, error } = await db.from("academy_settings")
    .select("payment_instructions").eq("id", true).maybeSingle();
  if (error) throw new HttpError(500, "Could not load payment instructions.");
  return (data?.payment_instructions as string) ?? "";
}

export async function setPaymentInstructions(
  db: Db, adminId: string, text: string
): Promise<string> {
  void adminId;
  const { error } = await db.from("academy_settings")
    .update({ payment_instructions: text, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) throw new HttpError(500, "Could not save payment instructions.");
  return text;
}
