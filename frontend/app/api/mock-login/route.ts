import { NextRequest, NextResponse } from "next/server";
import { PROFILES } from "@/lib/mock-data";
import { Role } from "@/lib/types";
import {
  encodeSessionCookie,
  SESSION_COOKIE,
  SESSION_TTL_MS,
} from "@/lib/auth/session";

const DEMO_PASSWORDS: Record<Role, string> = {
  student: "batch04-student",
  instructor: "mentor-forgeline",
  admin: "admin-lahore",
};

// Mock login. Mirrors the future Supabase auth call: validates credentials and
// sets an httpOnly session cookie. Returns the public profile shape.
export async function POST(req: NextRequest) {
  let body: { role?: Role; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { role, email, password } = body;
  if (!role || !["student", "instructor", "admin"].includes(role)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const profile = PROFILES.find(
    (p) => p.role === role && p.email.toLowerCase() === (email ?? "").toLowerCase()
  );

  // Generic error — never reveal which field failed.
  if (!profile || password !== DEMO_PASSWORDS[role]) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 }
    );
  }

  const cookieValue = encodeSessionCookie({
    userId: profile.id,
    role: profile.role,
    name: profile.full_name,
    email: profile.email,
  });

  const res = NextResponse.json({
    user: {
      userId: profile.id,
      role: profile.role,
      name: profile.full_name,
      email: profile.email,
    },
  });
  res.cookies.set(SESSION_COOKIE, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}
