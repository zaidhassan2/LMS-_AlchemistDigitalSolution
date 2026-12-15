import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { config } from "../config";
import { requireAuth, requireRole, type AuthedRequest } from "../middleware/auth";
import * as authCtrl from "../controllers/auth";
import * as batchesCtrl from "../controllers/batches";
import * as attendanceCtrl from "../controllers/attendance";
import * as feesCtrl from "../controllers/fees";
import * as contentCtrl from "../controllers/content";
import * as assessCtrl from "../controllers/assessments";
import * as commsCtrl from "../controllers/comms";
import * as regCtrl from "../controllers/registrations";
import * as enrollCtrl from "../controllers/enrollments";
import { bootstrap as bootstrapCtrl } from "../controllers/bootstrap";
import { makeUpload, uploadErrorHandler } from "../middleware/upload";
import * as uploadsCtrl from "../controllers/uploads";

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
router.get("/bootstrap", requireAuth, h(bootstrapCtrl));
router.post("/auth/register", authLimiter, h(authCtrl.registerPublic));
router.post("/auth/register-student", authLimiter, requireAuth, requireRole("admin"), h(authCtrl.register));
router.post("/auth/register-instructor", authLimiter, requireAuth, requireRole("admin"), h(authCtrl.registerInstructor));

// ── Registration approval (admin only) ────────────────────────────────────
router.get("/admin/registrations", requireAuth, requireRole("admin"), h(regCtrl.list));
router.post("/admin/registrations/:id/approve", requireAuth, requireRole("admin"), h(regCtrl.approve));
router.post("/admin/registrations/:id/reject", requireAuth, requireRole("admin"), h(regCtrl.reject));
router.delete("/admin/registrations/:id", requireAuth, requireRole("admin"), h(regCtrl.remove));

// ── Enrolment funnel: student catalog + requests, admin review ─────────────
router.get("/catalog/courses", requireAuth, requireRole("student"), h(enrollCtrl.catalog));
router.post("/enrollment-requests", authLimiter, requireAuth, requireRole("student"), h(enrollCtrl.createRequest));
router.get("/enrollment-requests", requireAuth, requireRole("student"), h(enrollCtrl.myRequests));
router.post("/enrollment-requests/:id/cancel", requireAuth, requireRole("student"), h(enrollCtrl.cancelRequest));

router.get("/admin/enrollment-requests", requireAuth, requireRole("admin"), h(enrollCtrl.adminList));
router.post("/admin/enrollment-requests/:id/approve", requireAuth, requireRole("admin"), h(enrollCtrl.adminApprove));
router.post("/admin/enrollment-requests/:id/reject", requireAuth, requireRole("admin"), h(enrollCtrl.adminReject));

router.get("/payment-instructions", requireAuth, h(enrollCtrl.getInstructions));
router.get("/admin/settings/payment-instructions", requireAuth, requireRole("admin"), h(enrollCtrl.getInstructions));
router.put("/admin/settings/payment-instructions", requireAuth, requireRole("admin"), h(enrollCtrl.putInstructions));
router.get("/students", requireAuth, h(authCtrl.students));
router.get("/profiles", requireAuth, h(authCtrl.profiles));
router.patch("/profile", requireAuth, h(authCtrl.updateMyProfile));

// ── Batches ───────────────────────────────────────────────────────────────
router.get("/batches", requireAuth, h(batchesCtrl.batches));
router.post("/batches", requireAuth, requireRole("admin"), h(batchesCtrl.create));
router.get("/batches/:batchId/roster", requireAuth, h(batchesCtrl.roster));
router.get("/enrollments", requireAuth, h(batchesCtrl.enrollments));
router.get("/schedule", requireAuth, h(batchesCtrl.schedule));
router.post("/batches/:batchId/roster", requireAuth, requireRole("admin"), h(batchesCtrl.addToRoster));
router.delete("/batches/:batchId/roster/:studentId", requireAuth, requireRole("admin"), h(batchesCtrl.removeFromRoster));

// ── Attendance ────────────────────────────────────────────────────────────
router.get("/batches/:batchId/attendance", requireAuth, h(attendanceCtrl.get));
router.put("/batches/:batchId/attendance", requireAuth, requireRole("admin", "instructor"), h(attendanceCtrl.put));

// ── Fees / payments ───────────────────────────────────────────────────────
router.get("/payments", requireAuth, requireRole("admin", "student"), h(feesCtrl.list));
router.post("/payments/record", requireAuth, requireRole("admin"), h(feesCtrl.record));
router.get("/payments/:id/receipt.pdf", requireAuth, requireRole("admin", "student"), h(feesCtrl.receiptPdf));
router.get("/payment-requests", requireAuth, h(feesCtrl.listRequests));
router.post("/payment-requests", requireAuth, requireRole("student"), h(feesCtrl.createRequest));
router.post("/payment-requests/:id/approve", requireAuth, requireRole("admin"), h(feesCtrl.approveRequest));
router.post("/payment-requests/:id/decline", requireAuth, requireRole("admin"), h(feesCtrl.declineRequest));

// ── Courses ───────────────────────────────────────────────────────────────
router.get("/courses", requireAuth, h(contentCtrl.listCourses));
router.get("/courses/picker", requireAuth, h(contentCtrl.listCoursesPicker));
router.post("/courses", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.createCourse));
router.get("/courses/:courseId", requireAuth, h(contentCtrl.getCourse));
router.patch("/courses/:courseId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.updateCourse));
router.post("/courses/:courseId/toggle-status", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.toggleCourse));
router.post("/courses/:courseId/instructor", requireAuth, requireRole("admin"), h(contentCtrl.assignInstructor));
router.post(
  "/courses/:courseId/thumbnail",
  requireAuth, requireRole("admin", "instructor"),
  makeUpload("image", "file"), uploadErrorHandler, h(contentCtrl.uploadThumbnail)
);

// ── Modules ───────────────────────────────────────────────────────────────
router.get("/modules", requireAuth, h(contentCtrl.listModules));
router.post("/modules", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.createModule));
router.patch("/modules/:moduleId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.renameModule));
router.delete("/modules/:moduleId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.deleteModule));
router.patch("/courses/:courseId/modules/reorder", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.reorderModules));

// ── Lessons ───────────────────────────────────────────────────────────────
router.get("/lessons", requireAuth, h(contentCtrl.listLessons));
router.get("/courses/:courseId/lessons", requireAuth, h(contentCtrl.listCourseLessons));
router.post("/lessons", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.createLesson));
router.get("/lessons/:lessonId", requireAuth, h(contentCtrl.getLesson));
router.patch("/lessons/:lessonId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.updateLesson));
router.delete("/lessons/:lessonId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.deleteLesson));
router.patch("/courses/:courseId/lessons/reorder", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.reorderLessons));

// ── Direct-to-Storage uploads (bypasses the ~4.5 MB serverless body limit) ──
router.post("/uploads/sign", requireAuth, h(uploadsCtrl.sign));
router.post("/uploads/confirm", requireAuth, h(uploadsCtrl.confirm));

// ── Lesson uploads + resources ────────────────────────────────────────────
router.post(
  "/lessons/:lessonId/video",
  requireAuth, requireRole("admin", "instructor"),
  makeUpload("video", "file"), uploadErrorHandler, h(contentCtrl.uploadLessonVideo)
);
router.post(
  "/lessons/:lessonId/resources",
  requireAuth, requireRole("admin", "instructor"),
  makeUpload("resource", "file"), uploadErrorHandler, h(contentCtrl.uploadResource)
);
router.delete("/lessons/:lessonId/resources/:resourceId", requireAuth, requireRole("admin", "instructor"), h(contentCtrl.removeResource));

// ── Signed URLs + progress ────────────────────────────────────────────────
router.get("/lessons/:lessonId/video-url", requireAuth, h(contentCtrl.lessonVideoUrl));
router.get("/lessons/:lessonId/resources/:resourceId/url", requireAuth, h(contentCtrl.resourceUrl));
router.get("/progress", requireAuth, h(contentCtrl.listProgress));
router.post("/progress/lessons/:lessonId/complete", requireAuth, requireRole("student"), h(contentCtrl.completeLesson));

// ── Assignments & quizzes ─────────────────────────────────────────────────
const verifyLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.verifyMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, error: "Too many requests. Try again later." },
});

router.get("/assignments", requireAuth, h(assessCtrl.listAssignments));
router.post("/assignments", requireAuth, requireRole("admin", "instructor"), h(assessCtrl.createAssignment));
router.delete("/assignments/:assignmentId", requireAuth, requireRole("admin", "instructor"), h(assessCtrl.deleteAssignment));
router.get("/assignments/:assignmentId/questions", requireAuth, h(assessCtrl.listQuestions));
router.post("/assignments/:assignmentId/quiz-attempt", requireAuth, requireRole("student"), h(assessCtrl.quizAttempt));

// ── Submissions & grading ─────────────────────────────────────────────────
router.get("/submissions", requireAuth, h(assessCtrl.listSubmissions));
router.post(
  "/submissions",
  requireAuth, requireRole("student"),
  makeUpload("submission", "file"), uploadErrorHandler, h(assessCtrl.submit)
);
router.patch("/submissions/:submissionId/grade", requireAuth, requireRole("admin", "instructor"), h(assessCtrl.grade));
router.get("/submissions/:submissionId/file-url", requireAuth, h(assessCtrl.submissionFile));

// ── Certificates ──────────────────────────────────────────────────────────
router.get("/certificates/me", requireAuth, h(assessCtrl.myCertificates));
router.get("/certificates/:certificateId.pdf", requireAuth, h(assessCtrl.certificatePdf));
router.get("/public/verify/:certificateId", verifyLimiter, h(assessCtrl.publicVerify));
router.get("/public/catalog", h(contentCtrl.publicCatalog));

// ── Messaging (1-on-1) ────────────────────────────────────────────────────
const messageLimiter = rateLimit({
  windowMs: 60_000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req as unknown as { userId?: string }).userId ?? req.ip ?? "anon",
  message: { data: null, error: "Too many messages. Slow down." },
});

router.post("/conversations", requireAuth, h(commsCtrl.createConversation));
router.get("/conversations", requireAuth, h(commsCtrl.listConversations));
router.get("/message-peers", requireAuth, h(commsCtrl.messagePeers));
router.get("/conversations/:conversationId/messages", requireAuth, h(commsCtrl.listThreadMessages));
router.post("/conversations/:conversationId/messages", requireAuth, messageLimiter, h(commsCtrl.sendMessage));
router.post("/conversations/:conversationId/read", requireAuth, h(commsCtrl.markRead));

// ── Announcements ─────────────────────────────────────────────────────────
router.get("/announcements", requireAuth, h(commsCtrl.listAnnouncements));
router.post("/announcements", requireAuth, requireRole("admin", "instructor"), h(commsCtrl.createAnnouncement));
router.post("/announcements/:announcementId/read", requireAuth, h(commsCtrl.markAnnouncementRead));
router.get("/announcements/unread-count", requireAuth, h(commsCtrl.unreadAnnouncements));
router.get("/notifications/unread", requireAuth, h(commsCtrl.unreadBadge));

// ── Analytics ─────────────────────────────────────────────────────────────
router.get("/analytics/admin", requireAuth, requireRole("admin"), h(commsCtrl.adminAnalytics));
router.get("/analytics/instructor", requireAuth, requireRole("instructor", "admin"), h(commsCtrl.instructorAnalytics));

export default router;
