export type SessionRole = "admin" | "instructor" | "student";

export type Session = {
  userId: string;
  role: SessionRole;
  name: string;
  email: string;
  exp: number; // epoch ms
};
