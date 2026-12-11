import { NextRequest, NextResponse } from "next/server";
import { PROFILES } from "@/lib/mock-data";
import {
  decodeSessionCookie,
  SESSION_COOKIE,
} from "@/lib/auth/session";

// Returns the current mock session profile (or 401). The client store uses
// this to bootstrap scoped data; later this becomes the Supabase session/user
// endpoint.
export async function GET(req: NextRequest) {
  const session = decodeSessionCookie(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  const profile = PROFILES.find((p) => p.id === session.userId);
  if (!profile) {
    return NextResponse.json({ error: "Unauthenticated." }, { status: 401 });
  }
  return NextResponse.json({
    user: {
      userId: session.userId,
      role: session.role,
      name: session.name,
      email: session.email,
    },
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      avatar_initials: profile.avatar_initials,
      avatar_color: profile.avatar_color,
      city: profile.city,
      joined_at: profile.joined_at,
    },
  });
}
