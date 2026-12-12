import { apiDelay, apiFetch } from "./client";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Certificate } from "@/lib/types";

export async function listCertificates(scope: Scope): Promise<Certificate[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Certificate[] }>("/certificates/me");
    return res.data;
  }
  await apiDelay(120);
  if (scope.role === "student") {
    return db.certificates
      .filter((c) => c.student_id === scope.userId)
      .map((c) => ({ ...c }));
  }
  if (scope.role === "instructor") {
    const courseIds = new Set(
      db.courses
        .filter((c) => c.instructor_id === scope.userId || c.created_by === scope.userId)
        .map((c) => c.id)
    );
    const batchIds = new Set(
      db.batches.filter((b) => b.instructor_id === scope.userId).map((b) => b.id)
    );
    return db.certificates.filter(
      (c) =>
        c.instructor_name &&
        (courseIds.size > 0 || batchIds.size > 0) &&
        db.profiles.some(
          (p) =>
            p.full_name === c.student_name &&
            db.enrollments.some(
              (e) =>
                e.student_id === p.id &&
                (courseIds.has(e.course_id) || batchIds.has(e.batch_id))
            )
        )
    );
  }
  return db.certificates.map((c) => ({ ...c }));
}

// Public directory used by the verify widget sample chips — exposes ONLY the
// certificate code, nothing else.
export async function listPublicCertificateCodes(): Promise<string[]> {
  // Real mode: no public endpoint lists certificate codes (by design),
  // so the sample chips are hidden.
  if (isSupabaseConfigured()) return [];
  await apiDelay(120);
  return db.certificates.map((c) => c.certificate_code);
}

// Public verification — no scope, intentionally exposes only safe fields.
export async function verifyCertificate(code: string): Promise<Certificate | null> {
  if (isSupabaseConfigured()) {
    try {
      const res = await apiFetch<{ data: Certificate }>(
        `/public/verify/${encodeURIComponent(code.trim())}`
      );
      return res.data;
    } catch {
      return null;
    }
  }
  await apiDelay(250);
  const cleaned = code.trim().toUpperCase();
  if (!/^FGL-\d{4}-\d{4}$/.test(cleaned)) return null;
  const cert = db.certificates.find(
    (c) => c.certificate_code.toUpperCase() === cleaned
  );
  return cert ? { ...cert } : null;
}
