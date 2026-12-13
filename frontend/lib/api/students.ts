import { apiFetch } from "./client";
import { Scope } from "./scope";
import {
  RegisterInstructorInput,
  RegisterStudentInput,
} from "@/lib/validation/schemas";
import { Profile } from "@/lib/types";

export async function listStudents(scope: Scope): Promise<Profile[]> {
  const res = await apiFetch<{ data: Profile[] }>("/students");
  return res.data;
}

export async function listAllProfiles(scope: Scope): Promise<Profile[]> {
  const res = await apiFetch<{ data: Profile[] }>("/profiles");
  return res.data;
}

export async function updateProfile(
  scope: Scope,
  input: { full_name: string; phone: string; city?: string }
): Promise<Profile> {
  const res = await apiFetch<{ data: Profile }>("/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return res.data;
}

export async function registerStudent(
  scope: Scope,
  input: RegisterStudentInput
): Promise<Profile> {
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

// Admin-only: create an instructor account via POST /auth/register-instructor.
export async function registerInstructor(
  scope: Scope,
  input: RegisterInstructorInput
): Promise<{ profile: Profile; temporary_password: string }> {
  const res = await apiFetch<{
    data: { profile: Profile; temporary_password: string };
  }>("/auth/register-instructor", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}
