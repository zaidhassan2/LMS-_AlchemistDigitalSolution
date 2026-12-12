import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { randomUUID } from "crypto";
import { config } from "./config";
import routes from "./routes";
import { errorHandler } from "./middleware/auth";
import { verifyLocalSignature } from "./services/storage";
import fs from "fs";
import path from "path";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // Render / Vercel sit behind a proxy

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false, // API returns JSON/PDF, not HTML
    crossOriginResourcePolicy: { policy: "same-site" },
  })
);

// Strict CORS — only the configured frontend origin(s)
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow server-to-server / curl (no origin) and configured frontends
      if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  })
);

// Request id + minimal logging (never log bodies — they can contain PII)
app.use((req, res, next) => {
  const id = (req.headers["x-request-id"] as string) || randomUUID();
  res.setHeader("x-request-id", id);
  const start = Date.now();
  res.on("finish", () => {
    console.log(`[${id}] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

app.use(express.json({ limit: "1mb" }));

// Global rate limit
app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { data: null, error: "Too many requests. Slow down." },
  })
);

app.use("/api/v1", routes);

// Local-storage file serving (STORAGE_MODE=local only). Public buckets are
// open; private buckets require a valid HMAC signature + expiry.
if (config.storageMode === "local") {
  const MIME: Record<string, string> = {
    ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".zip": "application/zip", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".png": "image/png", ".webp": "image/webp",
  };
  app.get("/files/:bucket/*", (req, res) => {
    const bucket = req.params.bucket;
    const objectPath = String((req.params as Record<string, unknown>)[0] ?? "");
    const root = path.resolve(__dirname, "../.uploads");
    let fsPath: string | null;
    if (bucket === "thumbnails") {
      // Public bucket — no signature needed.
      const p = path.resolve(root, bucket, objectPath);
      fsPath = p.startsWith(root) ? p : null;
    } else {
      const { exp, sig } = req.query as Record<string, string>;
      fsPath = verifyLocalSignature(bucket, objectPath, exp ?? "", sig ?? "");
      if (!fsPath) return res.status(403).json({ data: null, error: "Invalid or expired file URL." });
    }
    if (!fsPath || !fs.existsSync(fsPath)) return res.status(404).json({ data: null, error: "Not found." });
    const ext = path.extname(fsPath).toLowerCase();
    res.setHeader("Content-Type", MIME[ext] ?? "application/octet-stream");
    fs.createReadStream(fsPath).pipe(res);
  });
}

// 404 for unknown API routes
app.use("/api", (_req, res) => res.status(404).json({ data: null, error: "Not found." }));

app.use(errorHandler);

export default app;

// Only listen when run directly (`npm run dev` / `node dist/server.js`).
// Vercel imports `app` as a serverless function and must NOT bind a port.
if (require.main === module) {
  app.listen(config.port, "0.0.0.0", () => {
    console.log(`Forgeline API listening on http://0.0.0.0:${config.port}`);
  });
}
