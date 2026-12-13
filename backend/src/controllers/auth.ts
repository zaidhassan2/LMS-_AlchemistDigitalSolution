import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody } from "../middleware/auth";
import {
  getProfile,
  listStudents,
  listAllProfiles,
  updateProfile,
  registerStudent,
  registerPublic as registerPublicService,
  registerInstructor as registerInstructorService,
} from "../services/students";
import {
  profileUpdateSchema,
  registerStudentSchema,
  registerPublicSchema,
  registerInstructorSchema,
} from "../validation/schemas";
import { sendRegistrationEmail } from "../services/mailer";

export async function me(req: AuthedRequest, res: Response) {
  const profile = await getProfile(req.db, req.userId);
  res.json({
    data: {
      user: { userId: req.userId, role: req.role, name: profile.full_name, email: profile.email },
      profile,
    },
    error: null,
  });
}

export async function students(req: AuthedRequest, res: Response) {
  const data = await listStudents(req.db, req.role, req.userId);
  res.json({ data, error: null });
}

export async function profiles(req: AuthedRequest, res: Response) {
  const data = await listAllProfiles(req.db, req.role, req.userId);
  res.json({ data, error: null });
}

export async function updateMyProfile(req: AuthedRequest, res: Response) {
  const input = parseBody(profileUpdateSchema, req.body);
  const data = await updateProfile(req.db, req.userId, input);
  res.json({ data, error: null });
}

export async function register(req: AuthedRequest, res: Response) {
  const input = parseBody(registerStudentSchema, req.body);
  const { profile, temporary_password } = await registerStudent(req.db, input);
  res.status(201).json({ data: { profile, temporary_password }, error: null });
}

// Public self-registration — student or instructor. The account is created
// banned + 'pending'; an admin must approve before sign-in is possible.
// The response is deliberately generic (no profile, no role echo) so the
// endpoint cannot be used to enumerate accounts.
export async function registerPublic(req: AuthedRequest, res: Response) {
  const input = parseBody(registerPublicSchema, req.body);
  const { userId } = await registerPublicService(input);
  // Await the send — Vercel freezes the function after the response. A mail
  // failure must not fail the registration.
  await sendRegistrationEmail({
    kind: "received",
    to: input.email,
    name: input.full_name,
    role: input.role,
  }).catch(() => ({ email_sent: false }));
  console.log(`[auth] registration request ${userId} (${input.role})`);
  res.status(201).json({
    data: { message: "Request received. You will get an email once an admin reviews it." },
    error: null,
  });
}

// Admin-only instructor creation.
export async function registerInstructor(req: AuthedRequest, res: Response) {
  const input = parseBody(registerInstructorSchema, req.body);
  const { profile, temporary_password } = await registerInstructorService(req.db, input);
  res.status(201).json({ data: { profile, temporary_password }, error: null });
}
