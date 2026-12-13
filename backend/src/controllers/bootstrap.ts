import { Response } from "express";
import type { AuthedRequest } from "../middleware/auth";
import * as studentsSvc from "../services/students";
import * as batchesSvc from "../services/batches";
import * as contentSvc from "../services/content";
import * as assessSvc from "../services/assessments";
import * as paymentsSvc from "../services/payments";
import * as msgSvc from "../services/messages";
import * as annSvc from "../services/announcements";
import * as certSvc from "../services/certificates";

// Single-roundtrip dashboard payload. Replaces the ~16 parallel client calls
// the store used to make on every load; all queries run concurrently here and
// each is individually fault-tolerant so one bad query can't blank a page.
export async function bootstrap(req: AuthedRequest, res: Response) {
  const db = req.db;
  const { role, userId } = req;

  const safe = <T>(p: Promise<T>, fb: T): Promise<T> => p.catch(() => fb);

  const [
    profiles,
    peers,
    courses,
    batches,
    enrollments,
    lessons,
    progress,
    assignments,
    submissions,
    payments,
    announcements,
    certificates,
    schedule,
  ] = await Promise.all([
    safe(studentsSvc.listAllProfiles(db, role, userId), []),
    safe(msgSvc.listMessagePeers(db, role, userId), []),
    safe(contentSvc.listCourses(db, role, userId), []),
    safe(batchesSvc.listBatches(db, role, userId), []),
    safe(batchesSvc.listEnrollments(db), []),
    safe(contentSvc.listLessons(db, role, userId), []),
    safe(contentSvc.listLessonProgress(db, role, userId), []),
    safe(assessSvc.listAssignments(db, role, userId), []),
    safe(assessSvc.listSubmissions(db, role, userId), []),
    // Fees are admin|student only — instructors get an empty list, same as
    // the dedicated /payments route behaviour.
    role === "instructor"
      ? Promise.resolve([])
      : safe(paymentsSvc.listPayments(db, role, userId), []),
    safe(annSvc.listAnnouncements(db, role, userId), []),
    safe(certSvc.listCertificates(db, role, userId), []),
    safe(batchesSvc.listScheduleEvents(db), []),
  ]);

  // Modules: same fan-out the /modules controller performs.
  const modules = await safe(
    Promise.all(
      courses.map((c) =>
        contentSvc.listModulesForCourse(db, c.id as string).catch(() => [])
      )
    ).then((nested) => nested.flat()),
    []
  );

  // Messages: conversations, then each thread's messages — server-side so the
  // client pays one HTTP roundtrip instead of 1+N.
  const messages = await (async () => {
    try {
      const convs = await msgSvc.listConversations(db, userId);
      const threads = await Promise.all(
        convs.map(async (c) => {
          try {
            return (await msgSvc.listMessages(db, userId, c.id)).messages;
          } catch {
            return [];
          }
        })
      );
      return threads.flat();
    } catch {
      return [];
    }
  })();

  // Quiz questions for quiz assignments in scope (answer key stays server-side
  // for students — listQuizQuestions already handles that).
  const quizQuestions: Record<string, unknown[]> = {};
  await Promise.all(
    assignments
      .filter((a) => a.kind === "quiz")
      .map(async (a) => {
        try {
          quizQuestions[a.id as string] = await assessSvc.listQuizQuestions(
            db, role, userId, a.id as string
          );
        } catch {
          quizQuestions[a.id as string] = [];
        }
      })
  );

  const profile = await safe(studentsSvc.getProfile(db, userId), null);

  const toGradeCount =
    role === "student"
      ? 0
      : submissions.filter((s) => s.status === "submitted").length;
  const pendingDuesPkr = payments.reduce(
    (sum, p) => sum + ((p as { due_pkr?: number }).due_pkr ?? 0),
    0
  );

  res.json({
    data: {
      // Session identity rides along so the client can bootstrap auth + data
      // in this single roundtrip (replaces the separate /auth/me call).
      user: {
        userId,
        role,
        name: profile?.full_name ?? "",
        email: profile?.email ?? "",
      },
      profile,
      profiles,
      peers,
      courses,
      batches,
      enrollments,
      modules,
      lessons,
      progress,
      assignments,
      submissions,
      payments,
      announcements,
      messages,
      certificates,
      schedule,
      quizQuestions,
      stats: { toGradeCount, pendingDuesPkr },
    },
    error: null,
  });
}
