import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { randomUUID } from "crypto";
import { config } from "./config";
import routes from "./routes";
import { errorHandler } from "./middleware/auth";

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

// 404 for unknown API routes
app.use("/api", (_req, res) => res.status(404).json({ data: null, error: "Not found." }));

app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Forgeline API listening on http://localhost:${config.port}`);
});
