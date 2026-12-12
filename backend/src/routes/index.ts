import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { config } from "../config";
import { requireAuth, requireRole, type AuthedRequest } from "../middleware/auth";
import * as authCtrl from "../controllers/auth";
import * as batchesCtrl from "../controllers/batches";
import * as attendanceCtrl from "../controllers/attendance";
import * as feesCtrl from "../controllers/fees";

const router = Router();

// Wrap async controllers so errors reach the central error handler.
const h =
  (fn: (req: AuthedRequest, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req as AuthedRequest, res).catch(next);

const authLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, error: "Too many attempts. Try again later." },
});

// ── Auth / profiles ───────────────────────────────────────────────────────
router.get("/health", (_req, res) => res.json({ data: { ok: true }, error: null }));
router.get("/auth/me", requireAuth, h(authCtrl.me));
router.post("/auth/register-student", authLimiter, requireAuth, requireRole("admin"), h(authCtrl.register));
router.get("/students", requireAuth, h(authCtrl.students));
router.get("/profiles", requireAuth, h(authCtrl.profiles));
router.patch("/profile", requireAuth, h(authCtrl.updateMyProfile));

// ── Batches ───────────────────────────────────────────────────────────────
router.get("/batches", requireAuth, h(batchesCtrl.batches));
router.post("/batches", requireAuth, requireRole("admin"), h(batchesCtrl.create));
router.get("/batches/:batchId/roster", requireAuth, h(batchesCtrl.roster));
router.post("/batches/:batchId/roster", requireAuth, requireRole("admin"), h(batchesCtrl.addToRoster));
router.delete("/batches/:batchId/roster/:studentId", requireAuth, requireRole("admin"), h(batchesCtrl.removeFromRoster));

// ── Attendance ────────────────────────────────────────────────────────────
router.get("/batches/:batchId/attendance", requireAuth, h(attendanceCtrl.get));
router.put("/batches/:batchId/attendance", requireAuth, requireRole("admin", "instructor"), h(attendanceCtrl.put));

// ── Fees / payments ───────────────────────────────────────────────────────
router.get("/payments", requireAuth, requireRole("admin", "student"), h(feesCtrl.list));
router.post("/payments/record", requireAuth, requireRole("admin"), h(feesCtrl.record));
router.get("/payments/:id/receipt.pdf", requireAuth, requireRole("admin", "student"), h(feesCtrl.receiptPdf));

export default router;
