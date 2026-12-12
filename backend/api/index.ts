import app from "../src/server";
import type { Request, Response } from "express";

// Vercel serverless wrapper for the Express app.
// All API traffic is rewritten here; normalize the path into /api/v1 so the
// app routes match regardless of how the platform routed the request.
export default function handler(req: Request, res: Response) {
  const url = req.url ?? "/";
  if (!url.startsWith("/api/v1") && !url.startsWith("/files/")) {
    req.url = `/api/v1${url === "/" ? "" : url}`;
  }
  return app(req, res);
}
