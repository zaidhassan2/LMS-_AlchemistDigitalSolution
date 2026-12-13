import { randomInt } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../lib/supabase";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate } from "../utils/format";

type Db = SupabaseClient;

export interface CertificateDTO {
  id: string;
  certificate_code: string;
  student_id: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  issue_date: string;
  instructor_name: string;
  grade: string;
}

// ---------------------------------------------------------------------------
// Auto-issue: 100% lessons AND every required_for_certificate assignment
// passed (graded submission score>=pass_score, or passed quiz attempt).
// Called after lesson completion, grading, and quiz attempts. Issues once —
// unique (student_id, course_id) enforced by index + existence check.
// ---------------------------------------------------------------------------
export async function maybeIssueCertificate(studentId: string, courseId: string): Promise<CertificateDTO | null> {
  const { data: enr } = await serviceClient.from("enrollments").select("*")
    .eq("student_id", studentId).eq("course_id", courseId).maybeSingle();
  if (!enr || enr.status !== "active") return null;

  const lessonsDone = (enr.lessons_completed ?? 0) >= (enr.lessons_total ?? 0) && (enr.lessons_total ?? 0) > 0;
  if (!lessonsDone) return null;

  const { data: required } = await serviceClient.from("assignments").select("id, kind, pass_score")
    .eq("course_id", courseId).eq("required_for_certificate", true);
  if (!required?.length) {
    // No required assignments → lessons alone qualify
  } else {
    for (const a of required) {
      if (a.kind === "quiz") {
        const { data: att } = await serviceClient.from("quiz_attempts").select("passed")
          .eq("assignment_id", a.id).eq("student_id", studentId)
          .order("submitted_at", { ascending: false }).limit(1).maybeSingle();
        if (!att?.passed) return null;
      } else {
        const { data: sub } = await serviceClient.from("submissions").select("score")
          .eq("assignment_id", a.id).eq("student_id", studentId).eq("status", "graded").maybeSingle();
        if (!sub || (sub.score ?? -1) < (a.pass_score ?? 0)) return null;
      }
    }
  }

  // Already issued?
  const { data: existing } = await serviceClient.from("certificates").select("id")
    .eq("student_id", studentId).eq("course_id", courseId).eq("status", "issued").maybeSingle();
  if (existing) return null;

  // Names for the DTO
  const [{ data: student }, { data: course }, { data: batch }] = await Promise.all([
    serviceClient.from("profiles").select("full_name").eq("id", studentId).single(),
    serviceClient.from("courses").select("title").eq("id", courseId).single(),
    serviceClient.from("batches").select("name, instructor_id").eq("id", enr.batch_id).single(),
  ]);
  const { data: instructor } = batch?.instructor_id
    ? await serviceClient.from("profiles").select("full_name").eq("id", batch.instructor_id).single()
    : { data: null };

  // Certificate id: FGL-YYYY-#### with RANDOM digits (no sequential leaks).
  // Unique constraint + retry on the rare collision.
  const year = new Date().getFullYear();
  let cert: Record<string, unknown> | null = null;
  for (let attempt = 0; attempt < 5 && !cert; attempt++) {
    const code = `FGL-${year}-${String(randomInt(0, 10000)).padStart(4, "0")}`;
    const { data, error } = await serviceClient.from("certificates").insert({
      certificate_id: code,
      student_id: studentId,
      course_id: courseId,
      batch_id: enr.batch_id,
      grade: "Pass",
      status: "issued",
    }).select().single();
    if (!error && data) cert = data;
    else if (error && !String(error.code).startsWith("23")) throw error;
  }
  if (!cert) return null;

  return {
    id: cert.id as string,
    certificate_code: cert.certificate_id as string,
    student_id: studentId,
    student_name: student?.full_name ?? "Student",
    course_title: course?.title ?? "Course",
    batch_name: batch?.name ?? "Batch",
    issue_date: displayDate(cert.issued_at as string),
    instructor_name: instructor?.full_name ?? "Instructor",
    grade: cert.grade as string,
  };
}

// ---------------------------------------------------------------------------
// Listing (scoped like the mock service)
// ---------------------------------------------------------------------------
async function compose(db: Db, rows: Record<string, unknown>[]): Promise<CertificateDTO[]> {
  const out: CertificateDTO[] = [];
  for (const c of rows) {
    const [{ data: s }, { data: co }, { data: b }] = await Promise.all([
      db.from("profiles").select("full_name").eq("id", c.student_id as string).maybeSingle(),
      db.from("courses").select("title").eq("id", c.course_id as string).maybeSingle(),
      db.from("batches").select("name, instructor_id").eq("id", c.batch_id as string).maybeSingle(),
    ]);
    let instructorName = "";
    if (b?.instructor_id) {
      const { data: i } = await db.from("profiles").select("full_name").eq("id", b.instructor_id as string).maybeSingle();
      instructorName = i?.full_name ?? "";
    }
    out.push({
      id: c.id as string,
      certificate_code: c.certificate_id as string,
      student_id: c.student_id as string,
      student_name: s?.full_name ?? "Student",
      course_title: co?.title ?? "Course",
      batch_name: b?.name ?? "Batch",
      issue_date: displayDate(c.issued_at as string),
      instructor_name: instructorName,
      grade: (c.grade as string) ?? "Pass",
    });
  }
  return out;
}

export async function listCertificates(db: Db, role: Role, userId: string): Promise<CertificateDTO[]> {
  let q = db.from("certificates").select("*");
  if (role === "student") q = q.eq("student_id", userId);
  const { data, error } = await q;
  if (error) throw error;
  let rows = data ?? [];
  if (role === "instructor") {
    const { data: courses } = await db.from("courses").select("id").or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
    const { data: batches } = await db.from("batches").select("id").eq("instructor_id", userId);
    const courseIds = new Set((courses ?? []).map((c) => c.id));
    const batchIds = new Set((batches ?? []).map((b) => b.id));
    rows = rows.filter((c) => courseIds.has(c.course_id as string) || batchIds.has(c.batch_id as string));
  }
  return compose(db, rows);
}

// Public verify — format check + SECURITY DEFINER RPC, safe fields only.
export async function verifyPublicCertificate(rawId: string) {
  const id = rawId.trim().toUpperCase();
  if (!/^FGL-\d{4}-\d{4}$/.test(id)) throw new HttpError(400, "Invalid certificate ID format.");
  const { data, error } = await serviceClient.rpc("verify_certificate", { p_certificate_id: id });
  if (error) throw new HttpError(500, "Verification failed.");
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new HttpError(404, "Certificate not found.");
  // Resolve instructor name for display (still public-safe fields only).
  let instructorName = "";
  const { data: certRow } = await serviceClient.from("certificates")
    .select("batch_id").eq("certificate_id", row.certificate_id as string).maybeSingle();
  if (certRow?.batch_id) {
    const { data: batch } = await serviceClient.from("batches")
      .select("instructor_id").eq("id", certRow.batch_id as string).maybeSingle();
    if (batch?.instructor_id) {
      const { data: prof } = await serviceClient.from("profiles")
        .select("full_name").eq("id", batch.instructor_id as string).maybeSingle();
      instructorName = prof?.full_name ?? "";
    }
  }
  return {
    certificate_id: row.certificate_id,
    certificate_code: row.certificate_id,
    student_name: row.student_name,
    course_title: row.course_title,
    batch_name: row.batch_name,
    issue_date: displayDate(row.issue_date as string),
    grade: row.grade,
    status: row.status,
    instructor_name: instructorName,
  };
}

// PDF data for owner/admin
export async function getCertificatePdfData(db: Db, role: Role, userId: string, certRowId: string) {
  const { data: c, error } = await db.from("certificates").select("*").eq("id", certRowId).maybeSingle();
  if (!c) {
    // allow lookup by certificate code too
    const { data: c2 } = await db.from("certificates").select("*").eq("certificate_id", certRowId).maybeSingle();
    if (!c2) throw new HttpError(404, "Certificate not found.");
    return finishPdf(db, role, userId, c2);
  }
  return finishPdf(db, role, userId, c);
}

async function finishPdf(db: Db, role: Role, userId: string, c: Record<string, unknown>) {
  if (role === "student" && c.student_id !== userId) throw new HttpError(403, "Forbidden");
  if (role === "instructor") {
    // Instructors may only download certificates for courses/batches they own.
    const [{ data: course }, { data: batch }] = await Promise.all([
      db.from("courses").select("id")
        .eq("id", c.course_id as string)
        .or(`instructor_id.eq.${userId},created_by.eq.${userId}`).maybeSingle(),
      db.from("batches").select("id")
        .eq("id", c.batch_id as string).eq("instructor_id", userId).maybeSingle(),
    ]);
    if (!course && !batch) throw new HttpError(403, "You can only download certificates for your own courses.");
  }
  const dto = (await compose(db, [c]))[0];
  const verifyUrl = `${process.env.FRONTEND_URL ?? "http://localhost:3000"}/verify/${dto.certificate_code}`;
  return { ...dto, verify_url: verifyUrl };
}
