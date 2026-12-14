import { Request, Response, NextFunction } from "express";
import { z, ZodError, ZodType } from "zod";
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
    // Never trust user_metadata. Fall back to profiles.role. The profile row
    // is always fetched — it also carries the approval status.
    let role: Role | undefined = metaRole;
    let status: string | undefined;

    const { data: profile } = await serviceClient
      .from("profiles")
      .select("role, status")
      .eq("id", userId)
      .maybeSingle();
    status = (profile?.status as string | undefined) ?? "approved";
    if (!role) {
      role = ((profile?.role as Role | undefined) ?? "student");
    }

    // Defense in depth: pending/rejected accounts must not use the API even
    // if they somehow hold a token (e.g. issued before the ban, or local-jwt
    // dev mode where Supabase bans are not enforced).
    if (status !== "approved") {
      res.status(403).json({
        data: null,
        error: "Your account is pending admin approval.",
        code: "ACCOUNT_NOT_APPROVED",
      });
      return;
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
export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  try {
    return schema.parse(body);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new HttpError(400, e.issues[0]?.message ?? "Invalid request body.");
    }
    throw e;
  }
}

export function parseQuery<T>(schema: ZodType<T>, query: unknown): T {
  try {
    return schema.parse(query);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new HttpError(400, e.issues[0]?.message ?? "Invalid query parameters.");
    }
    throw e;
  }
}

export function parseParams<T>(schema: ZodType<T>, params: unknown): T {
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
  // Malformed JSON bodies (body-parser SyntaxError / entity.parse.failed).
  if (
    (err as { type?: string })?.type === "entity.parse.failed" ||
    (err instanceof SyntaxError && (err as { status?: number }).status === 400)
  ) {
    return res.status(400).json({ data: null, error: "Invalid request body." });
  }
  // Body-parser / client errors (oversized payload etc.) must not be
  // reported as 500. They carry an HTTP status but are not HttpError.
  const clientErr = err as { status?: number; type?: string };
  if (
    typeof clientErr?.status === "number" &&
    clientErr.status >= 400 &&
    clientErr.status < 500
  ) {
    const msg =
      clientErr.status === 413
        ? "Request body is too large."
        : clientErr.status === 400
        ? "Invalid request body."
        : "Invalid request.";
    return res.status(clientErr.status).json({ data: null, error: msg });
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
