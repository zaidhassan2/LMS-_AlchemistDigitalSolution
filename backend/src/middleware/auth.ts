import { Request, Response, NextFunction } from "express";
import { z, ZodError, ZodSchema } from "zod";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { serviceClient, userClient } from "../lib/supabase";

export type Role = "admin" | "instructor" | "student";

export interface AuthedRequest extends Request {
  userId: string;
  role: Role;
  accessToken: string;
  db: ReturnType<typeof userClient>;
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Auth middleware — verifies the Supabase JWT, loads the profile, attaches
// { userId, role, db } where db is an RLS-scoped client for this request.
// ---------------------------------------------------------------------------
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Authentication required.");

    let userId: string;
    let metaRole: Role | undefined;

    if (config.authMode === "local-jwt") {
      // Dev-only path: verify the Supabase-style JWT locally. PostgREST applies
      // the same claims to RLS, so behavior matches production.
      if (!config.jwtSecret) throw new HttpError(500, "SUPABASE_JWT_SECRET not configured.");
      let payload: jwt.JwtPayload;
      try {
        payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
      } catch {
        throw new HttpError(401, "Invalid or expired session.");
      }
      userId = payload.sub as string;
      const r = payload.app_metadata?.role;
      metaRole = r === "admin" || r === "instructor" || r === "student" ? r : undefined;
    } else {
      const { data: userData, error } = await serviceClient.auth.getUser(token);
      if (error || !userData.user) throw new HttpError(401, "Invalid or expired session.");
      userId = userData.user.id;
      const r = userData.user.app_metadata?.role as Role | undefined;
      metaRole = r === "admin" || r === "instructor" || r === "student" ? r : undefined;
    }

    // Role comes from app_metadata (set server-side at signup / by admin).
    // Never trust user_metadata. Fall back to profiles.role.
    let role: Role | undefined = metaRole;

    if (!role) {
      const { data: profile } = await serviceClient
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      role = (profile?.role as Role) ?? "student";
    }

    (req as AuthedRequest).userId = userId;
    (req as AuthedRequest).role = role;
    (req as AuthedRequest).accessToken = token;
    (req as AuthedRequest).db = userClient(token);
    next();
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// Role guard
// ---------------------------------------------------------------------------
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const r = (req as AuthedRequest).role;
    if (!r || !roles.includes(r)) {
      return res.status(403).json({ data: null, error: "You do not have access to this resource." });
    }
    next();
  };
}

// ---------------------------------------------------------------------------
// Zod helpers — validate body / query / params; throws 400 on failure
// ---------------------------------------------------------------------------
export function parseBody<T>(schema: ZodSchema<T, z.ZodTypeDef, unknown>, body: unknown): T {
  try {
    return schema.parse(body);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new HttpError(400, e.issues[0]?.message ?? "Invalid request body.");
    }
    throw e;
  }
}

export function parseQuery<T>(schema: ZodSchema<T, z.ZodTypeDef, unknown>, query: unknown): T {
  try {
    return schema.parse(query);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new HttpError(400, e.issues[0]?.message ?? "Invalid query parameters.");
    }
    throw e;
  }
}

export function parseParams<T>(schema: ZodSchema<T, z.ZodTypeDef, unknown>, params: unknown): T {
  try {
    return schema.parse(params);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new HttpError(400, e.issues[0]?.message ?? "Invalid route parameters.");
    }
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Central error handler — never leaks stack traces or SQL errors.
// ---------------------------------------------------------------------------
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ data: null, error: err.message });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ data: null, error: err.issues[0]?.message ?? "Validation failed." });
  }
  // Supabase / PostgREST errors carry a `code` + `message`; surface a generic
  // message and log details server-side only.
  const anyErr = err as { message?: string; code?: string; details?: string };
  console.error("[api:error]", anyErr?.code ?? "", anyErr?.message ?? err);
  const status = typeof anyErr?.code === "string" && anyErr.code.startsWith("PGRST") ? 400 : 500;
  res.status(status).json({
    data: null,
    error: status === 500 ? "Something went wrong. Please try again." : "Invalid request.",
  });
}
