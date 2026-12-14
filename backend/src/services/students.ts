import type { SupabaseClient } from "@supabase/supabase-js";
import { serviceClient } from "../lib/supabase";
import { HttpError, type Role } from "../middleware/auth";
import { displayDate } from "../utils/format";
import { randomPassword } from "../utils/dates";
import type {
  RegisterInstructorInput,
  RegisterPublicInput,
  RegisterStudentInput,
} from "../validation/schemas";

type Db = SupabaseClient;

export interface ProfileDTO {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  avatar_initials: string;
  avatar_color: string;
  city: string;
  joined_at: string;
}

export function toProfileDTO(row: Record<string, unknown>): ProfileDTO {
  return {
    id: row.id as string,
    full_name: row.full_name as string,
    email: row.email as string,
    phone: (row.phone as string) ?? "",
    role: row.role as Role,
    avatar_initials: (row.avatar_initials as string) ?? "",
    avatar_color: (row.avatar_color as string) ?? "#2F5BFF",
    city: (row.city as string) ?? "",
    joined_at: displayDate(row.joined_at as string),
  };
}

export async function getProfile(db: Db, userId: string): Promise<ProfileDTO> {
  const { data, error } = await db.from("profiles").select("*").eq("id", userId).single();
  if (error || !data) throw new HttpError(404, "Profile not found.");
  return toProfileDTO(data);
}

// Students list — scoped exactly like the mock service did:
// admin → all students; instructor → students in their batches/courses;
// student → only self.
export async function listStudents(db: Db, role: Role, userId: string): Promise<ProfileDTO[]> {
  if (role === "student") {
    return [await getProfile(db, userId)];
  }
  if (role === "admin") {
    const { data, error } = await db.from("profiles").select("*").eq("role", "student");
    if (error) throw error;
    return (data ?? []).map(toProfileDTO);
  }
  // instructor: students enrolled in batches they teach or courses they own
  const { data: batches } = await db.from("batches").select("id").eq("instructor_id", userId);
  const { data: courses } = await db
    .from("courses")
    .select("id")
    .or(`instructor_id.eq.${userId},created_by.eq.${userId}`);
  const batchIds = (batches ?? []).map((b) => b.id);
  const courseIds = (courses ?? []).map((c) => c.id);
  let q = db.from("enrollments").select("student_id");
  const ors: string[] = [];
  if (batchIds.length) ors.push(`batch_id.in.(${batchIds.join(",")})`);
  if (courseIds.length) ors.push(`course_id.in.(${courseIds.join(",")})`);
  if (!ors.length) return [];
  q = q.or(ors.join(","));
  const { data: enr, error } = await q;
  if (error) throw error;
  const ids = Array.from(new Set((enr ?? []).map((e) => e.student_id)));
  if (!ids.length) return [];
  const { data: profiles, error: pErr } = await db.from("profiles").select("*").in("id", ids);
  if (pErr) throw pErr;
  return (profiles ?? []).map(toProfileDTO);
}

// All profiles the current user may message/reference (mirrors listAllProfiles).
export async function listAllProfiles(db: Db, role: Role, userId: string): Promise<ProfileDTO[]> {
  if (role === "admin") {
    const { data, error } = await db.from("profiles").select("*");
    if (error) throw error;
    return (data ?? []).map(toProfileDTO);
  }
  if (role === "student") return [await getProfile(db, userId)];
  // instructor: self + other instructors + students in own batches/courses
  const students = await listStudents(db, role, userId);
  const { data: instructors } = await db.from("profiles").select("*").eq("role", "instructor");
  const { data: me } = await db.from("profiles").select("*").eq("id", userId).single();
  const all = [...(instructors ?? []), ...(me ? [me] : []), ...((await db.from("profiles").select("*").in("id", students.map((s) => s.id))).data ?? [])];
  const seen = new Set<string>();
  return all.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true))).map(toProfileDTO);
}

export async function updateProfile(
  db: Db,
  userId: string,
  input: { full_name: string; phone: string; city?: string }
): Promise<ProfileDTO> {
  const initials = input.full_name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const { data, error } = await db
    .from("profiles")
    .update({
      full_name: input.full_name,
      phone: input.phone,
      ...(input.city ? { city: input.city } : {}),
      avatar_initials: initials,
    })
    .eq("id", userId)
    .select()
    .single();
  if (error) throw new HttpError(400, "Could not update profile.");
  return toProfileDTO(data);
}

const AVATAR_COLORS = ["#2F5BFF", "#E0435E", "#C99A00", "#1F9D55", "#63CFF2"];

// The auth trigger creates a bare profile — fill in name/phone/avatar.
// Works with any Db client that can update profiles (admin user-token or
// service client for public registration).
async function completeProfile(
  db: Db,
  userId: string,
  fullName: string,
  phone: string,
  city = ""
): Promise<ProfileDTO> {
  const { count: profileCount } = await db
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("id", userId);
  const color = AVATAR_COLORS[(profileCount ?? 0) % AVATAR_COLORS.length];
  const { data: prof, error: profErr } = await db
    .from("profiles")
    .update({
      full_name: fullName,
      phone,
      avatar_initials: fullName
        .split(/\s+/)
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase(),
      avatar_color: color,
      city,
    })
    .eq("id", userId)
    .select()
    .single();
  if (profErr) throw profErr;
  return toProfileDTO(prof);
}

async function createAuthUser(
  email: string,
  password: string,
  fullName: string,
  role: "student" | "instructor" | "admin",
  opts: { ban?: boolean } = {}
): Promise<string> {
  const { data: created, error: authErr } = await serviceClient.auth.admin.createUser({
    email: email.toLowerCase(),
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName }, // display name only — NOT role
    app_metadata: { role },
    // Pending-approval accounts are banned until an admin approves them.
    ...(opts.ban ? { ban_duration: "876000h" } : {}),
  });
  if (authErr) {
    if (authErr.message?.toLowerCase().includes("already")) {
      throw new HttpError(409, "A user with this email already exists.");
    }
    throw new HttpError(500, "Could not create the account.");
  }
  return created.user!.id;
}

// Public self-registration: student OR instructor, always created 'pending'
// and banned until an admin approves (role comes from the validated body —
// "admin" is rejected by the schema). No enrollment/fee.
export async function registerPublic(
  input: RegisterPublicInput
): Promise<{ userId: string }> {
  const userId = await createAuthUser(input.email, input.password, input.full_name, input.role, { ban: true });
  try {
    await completeProfile(serviceClient, userId, input.full_name, input.phone);
    // Set the role explicitly via the service client — the auth.users
    // trigger is a fallback, and the role guard allows service-role writes.
    const { error } = await serviceClient
      .from("profiles")
      .update({ status: "pending", signup_note: input.note ?? "", role: input.role })
      .eq("id", userId);
    if (error) throw new HttpError(500, "Could not save the registration request.");
  } catch (e) {
    // Roll back the auth user so a half-created account can't linger banned
    // and invisible — the email stays reusable for a retry.
    const { error: delErr } = await serviceClient.auth.admin.deleteUser(userId);
    if (delErr) {
      console.error("[auth] registerPublic rollback failed:", delErr.message);
    }
    throw e;
  }
  return { userId };
}

// Admin-only: creates an instructor account with a temporary password.
export async function registerInstructor(
  db: Db,
  input: RegisterInstructorInput
): Promise<{ profile: ProfileDTO; temporary_password: string }> {
  const tempPassword = randomPassword();
  const userId = await createAuthUser(input.email, tempPassword, input.full_name, "instructor");
  const profile = await completeProfile(db, userId, input.full_name, input.phone);
  // Ensure profiles.role matches app_metadata even if the auth trigger is
  // stale — service-role write bypasses the role guard.
  await serviceClient.from("profiles").update({ role: "instructor" }).eq("id", userId);
  return { profile: { ...profile, role: "instructor" }, temporary_password: tempPassword };
}

// Admin-only: creates the Supabase Auth user (role in app_metadata ONLY),
// then enrols them and records the fee plan + first payment.
export async function registerStudent(
  db: Db,
  input: RegisterStudentInput
): Promise<{ profile: ProfileDTO; temporary_password: string }> {
  const { data: course } = await db.from("courses").select("id, fee_pkr").eq("id", input.course_id).single();
  const { data: batch } = await db.from("batches").select("id, course_id, capacity, student_count").eq("id", input.batch_id).single();
  if (!course || !batch) throw new HttpError(404, "Course or batch not found.");
  if (batch.course_id !== course.id) throw new HttpError(400, "Batch does not belong to that course.");
  if ((batch.student_count ?? 0) >= (batch.capacity ?? 0)) {
    throw new HttpError(409, "Batch is at capacity.");
  }

  const tempPassword = randomPassword();
  const userId = await createAuthUser(input.email, tempPassword, input.full_name, "student");

  const profile = await completeProfile(db, userId, input.full_name, input.phone);

  const { count: lessonCount } = await db
    .from("lessons")
    .select("id", { count: "exact", head: true })
    .eq("course_id", course.id);

  const { error: enrErr } = await db.from("enrollments").insert({
    student_id: userId,
    batch_id: batch.id,
    course_id: course.id,
    level: "beginner",
    lessons_total: lessonCount ?? 0,
    fee_plan:
      input.fee_plan === "full" ? "full_paid" : input.fee_plan === "installment" ? "installment" : "pending",
  });
  if (enrErr) throw new HttpError(500, "Could not enrol the student.");

  await db.from("batches").update({ student_count: (batch.student_count ?? 0) + 1 }).eq("id", batch.id);

  const totalFee = course.fee_pkr ?? 0;
  const paidFirst = Math.min(input.first_payment_pkr, totalFee);
  const due = Math.max(0, totalFee - paidFirst);
  const { error: payErr } = await db.from("payments").insert({
    student_id: userId,
    batch_id: batch.id,
    instalment_label:
      input.fee_plan === "full" ? "Full fee" : `Instalment plan (${input.instalments_count}x)`,
    amount_pkr: totalFee,
    paid_pkr: paidFirst,
    due_pkr: due,
    due_date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    paid_at: paidFirst > 0 ? new Date().toISOString() : null,
    status: due === 0 ? "paid" : input.fee_plan === "pending" ? "pending_dues" : "installment_plan",
  });
  if (payErr) throw new HttpError(500, "Could not record the fee plan.");

  await db.from("fee_plans").insert({
    student_id: userId,
    batch_id: batch.id,
    course_id: course.id,
    plan: input.fee_plan === "full" ? "full_paid" : input.fee_plan === "installment" ? "installment" : "pending",
    total_pkr: totalFee,
    instalments_count: input.instalments_count,
  });

  return { profile, temporary_password: tempPassword };
}
