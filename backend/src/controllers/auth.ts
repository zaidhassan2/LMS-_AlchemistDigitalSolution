import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import { parseBody } from "../middleware/auth";
import { getProfile, listStudents, listAllProfiles, updateProfile, registerStudent } from "../services/students";
import { profileUpdateSchema, registerStudentSchema } from "../validation/schemas";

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
