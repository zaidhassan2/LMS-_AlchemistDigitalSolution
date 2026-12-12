import { apiDelay, apiFetch } from "./client";
import { db } from "./mock-db";
import { Scope } from "./scope";
import { Profile } from "@/lib/types";
import {
  RegisterInstructorInput,
  RegisterStudentInput,
} from "@/lib/validation/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS = ["#2F5BFF", "#E0435E", "#C99A00", "#1F9D55", "#63CFF2"];

export async function listStudents(scope: Scope): Promise<Profile[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Profile[] }>("/students");
    return res.data;
  }
  await apiDelay();
  if (scope.role === "student") {
    return db.profiles.filter((p) => p.id === scope.userId);
  }
  if (scope.role === "instructor") {
    const studentIds = new Set(
      db.enrollments
        .filter(
          (e) =>
            db.batches.some(
              (b) => b.id === e.batch_id && b.instructor_id === scope.userId
            ) ||
            db.courses.some(
              (c) => c.id === e.course_id && c.instructor_id === scope.userId
            )
        )
        .map((e) => e.student_id)
    );
    return db.profiles.filter((p) => studentIds.has(p.id));
  }
  return db.profiles.filter((p) => p.role === "student");
}

export async function listAllProfiles(scope: Scope): Promise<Profile[]> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Profile[] }>("/profiles");
    return res.data;
  }
  await apiDelay();
  if (scope.role === "student") return db.profiles.filter((p) => p.id === scope.userId);
  if (scope.role === "instructor") {
    return db.profiles.filter(
      (p) =>
        p.role === "instructor" &&
        p.id === scope.userId || p.role === "student"
    );
  }
  return [...db.profiles];
}

export async function updateProfile(
  scope: Scope,
  input: { full_name: string; phone: string; city?: string }
): Promise<Profile> {
  if (isSupabaseConfigured()) {
    const res = await apiFetch<{ data: Profile }>("/profile", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
    return res.data;
  }
  await apiDelay(300);
  const profile = db.profiles.find((p) => p.id === scope.userId);
  if (!profile) throw new Error("Profile not found.");
  profile.full_name = input.full_name;
  profile.phone = input.phone;
  if (input.city) profile.city = input.city;
  profile.avatar_initials = initials(input.full_name);
  return { ...profile };
}

export async function registerStudent(
  scope: Scope,
  input: RegisterStudentInput
): Promise<Profile> {
  if (scope.role !== "admin") throw new Error("Forbidden");

  if (isSupabaseConfigured()) {
    const res = await apiFetch<{
      data: { profile: Profile; temporary_password: string };
    }>("/auth/register-student", {
      method: "POST",
      body: JSON.stringify({
        full_name: input.full_name,
        email: input.email,
        phone: input.phone,
        course_id: input.course_id,
        batch_id: input.batch_id,
        fee_plan: input.fee_plan,
        instalments_count: input.instalments_count,
        first_payment_pkr: input.first_payment_pkr,
      }),
    });
    return res.data.profile;
  }

  await apiDelay(450);

  const course = db.courses.find((c) => c.id === input.course_id);
  const batch = db.batches.find((b) => b.id === input.batch_id);
  if (!course || !batch) throw new Error("Course or batch not found.");

  const id = `prof-${Date.now().toString(36)}`;
  const profile: Profile = {
    id,
    full_name: input.full_name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    role: "student",
    avatar_initials: initials(input.full_name),
    avatar_color: AVATAR_COLORS[db.profiles.length % AVATAR_COLORS.length],
    city: "Lahore",
    joined_at: "11 Dec 2026",
  };
  db.profiles.push(profile);

  const lessonsTotal = db.lessons.filter((l) => l.course_id === course.id).length || 24;
  db.enrollments.push({
    id: `enr-${Date.now().toString(36)}`,
    student_id: id,
    batch_id: batch.id,
    course_id: course.id,
    enrolled_at: "11 Dec 2026",
    progress_pct: 0,
    lessons_completed: 0,
    lessons_total: lessonsTotal,
    level: "Beginner",
    attendance_pct: 0,
  });
  batch.student_count += 1;

  const totalFee = course.fee_pkr;
  const paidFirst = Math.min(input.first_payment_pkr, totalFee);
  const due = Math.max(0, totalFee - paidFirst);
  db.payments.push({
    id: `pay-${Date.now().toString(36)}`,
    receipt_no: `FGL-R-${1183 + db.payments.length}`,
    student_id: id,
    batch_id: batch.id,
    instalment_label:
      input.fee_plan === "full"
        ? "Full fee"
        : `Instalment plan (${input.instalments_count}x)`,
    amount_pkr: totalFee,
    paid_pkr: paidFirst,
    due_pkr: due,
    due_date: "20 Dec 2026",
    paid_at: paidFirst > 0 ? "11 Dec 2026" : undefined,
    status: due === 0 ? "Paid" : input.fee_plan === "pending" ? "Pending dues" : "Installment plan",
  });

  // Seed an empty attendance row so the student appears on the batch grid.
  const dates = ["01 Dec 2026", "04 Dec 2026", "07 Dec 2026", "09 Dec 2026", "11 Dec 2026", "13 Dec 2026"];
  db.attendance.push({
    batch_id: batch.id,
    student_id: id,
    sessions: dates.map((date) => ({ date, status: "unmarked" as const })),
  });

  return profile;
}

// Admin-only: create an instructor account. Real mode hits
// POST /auth/register-instructor; mock mode appends to the demo store.
export async function registerInstructor(
  scope: Scope,
  input: RegisterInstructorInput
): Promise<{ profile: Profile; temporary_password: string }> {
  if (scope.role !== "admin") throw new Error("Forbidden");

  if (isSupabaseConfigured()) {
    const res = await apiFetch<{
      data: { profile: Profile; temporary_password: string };
    }>("/auth/register-instructor", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.data;
  }

  await apiDelay(450);
  const id = `prof-${Date.now().toString(36)}`;
  const temporary_password = "Demo@1234";
  const profile: Profile = {
    id,
    full_name: input.full_name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    role: "instructor",
    avatar_initials: initials(input.full_name),
    avatar_color: AVATAR_COLORS[db.profiles.length % AVATAR_COLORS.length],
    city: "Lahore",
    joined_at: "11 Dec 2026",
  };
  db.profiles.push(profile);
  return { profile, temporary_password };
}
