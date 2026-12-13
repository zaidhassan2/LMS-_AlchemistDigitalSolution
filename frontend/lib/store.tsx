"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Announcement,
  Assignment,
  Batch,
  Certificate,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Message,
  Module,
  NotificationItem,
  Payment,
  Profile,
  QuizQuestion,
  Role,
  ScheduleEvent,
  Submission,
} from "./types";
import { Session } from "./auth/session";
import { Scope } from "./api/scope";
import { apiFetch as apiFetchClient, registerToastHandler } from "./api/client";
import * as authApi from "./api/auth";
import * as studentsApi from "./api/students";
import * as batchesApi from "./api/batches";
import * as feesApi from "./api/fees";
import * as coursesApi from "./api/courses";
import * as modulesApi from "./api/modules";
import * as lessonsApi from "./api/lessons";
import * as progressApi from "./api/progress";
import * as assignmentsApi from "./api/assignments";
import * as submissionsApi from "./api/submissions";
import * as certificatesApi from "./api/certificates";
import * as messagesApi from "./api/messages";
import * as announcementsApi from "./api/announcements";
import * as analyticsApi from "./api/analytics";
import * as resourcesApi from "./api/resources";
import * as attendanceApi from "./api/attendance";
import { db } from "./api/mock-db";
import { isSupabaseConfigured } from "./supabase/client";
import { NewBatchInput, RegisterStudentInput } from "./validation/schemas";
import { LessonFormInput } from "./validation/lessons";
import { AnnouncementFormInput } from "./api/announcements";

type ToastMessage = {
  id: string;
  title: string;
  tone: "mint" | "electric" | "rose";
};

// Payload returned by GET /api/v1/bootstrap — one roundtrip for the whole
// dashboard dataset. Shapes match the individual endpoint DTOs.
type BootstrapPayload = {
  profiles: Profile[];
  peers: Profile[];
  courses: Course[];
  batches: Batch[];
  enrollments: Enrollment[];
  modules: Module[];
  lessons: Lesson[];
  progress: LessonProgress[];
  assignments: Assignment[];
  submissions: Submission[];
  payments: Payment[];
  announcements: (Announcement & { is_read: boolean })[];
  messages: Message[];
  certificates: Certificate[];
  schedule: ScheduleEvent[];
  quizQuestions: Record<string, QuizQuestion[]>;
  stats: { toGradeCount: number; pendingDuesPkr: number };
  user?: { userId: string; role: Role; name: string; email: string };
  profile?: Profile | null;
};

type AppContextValue = {
  session: Session | null;
  sessionReady: boolean;
  scope: Scope;
  available3dAssets: string[];
  currentProfile: Profile;
  profiles: Profile[];
  messagePeers: Profile[];
  courses: Course[];
  batches: Batch[];
  enrollments: Enrollment[];
  modules: Module[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  quizQuestions: Record<string, QuizQuestion[]>;
  submissions: Submission[];
  payments: Payment[];
  announcements: (Announcement & { is_read: boolean })[];
  messages: Message[];
  certificates: Certificate[];
  scheduleEvents: ScheduleEvent[];
  notifications: NotificationItem[];
  announcementCardDismissed: boolean;
  dismissAnnouncementCard: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toasts: ToastMessage[];
  pushToast: (title: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;

  // Derived metrics
  toGradeCount: number;
  pendingDuesTotal: number;
  unreadAnnouncementsCount: number;
  unreadDirectMessagesCount: number;
  refresh: () => Promise<void>;

  // Actions (all async under the hood; UI updates after refresh)
  markLessonComplete: (lessonId: string) => void;
  submitAssignment: (
    assignmentId: string,
    payload: {
      github_url?: string;
      file_name?: string;
      answers?: Record<string, number>;
      file?: File;
    }
  ) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;
  sendMessage: (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => void;
  markAnnouncementRead: (announcementId: string) => void;
  createAnnouncement: (payload: AnnouncementFormInput) => void;
  markAllNotificationsRead: () => void;
  toggleCourseStatus: (courseId: string) => void;
  assignCourseInstructor: (courseId: string, instructorId: string) => void;
  createCourse: (input: {
    title: string;
    category: Course["category"];
    description: string;
    duration_label: string;
    fee_pkr: number;
    instalments_count: number;
    thumbnail_url?: string;
  }) => void;
  addLesson: (payload: LessonFormInput & { module_id: string; course_id: string }) => void;
  updateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  deleteLesson: (lessonId: string) => void;
  reorderLesson: (lessonId: string, direction: "up" | "down") => void;
  moveLesson: (lessonId: string, targetIndex: number) => void;
  uploadLessonVideo: (lessonId: string, file: File) => void;
  updateCourse: (
    courseId: string,
    patch: {
      title?: string;
      description?: string;
      duration_label?: string;
      fee_pkr?: number;
      instalments_count?: number;
      thumbnail_url?: string;
      status?: Course["status"];
    }
  ) => void;
  createModule: (courseId: string, title: string) => void;
  renameModule: (moduleId: string, title: string) => void;
  deleteModule: (moduleId: string) => void;
  reorderModule: (moduleId: string, direction: "up" | "down") => void;
  attachResource: (
    lessonId: string,
    input: {
      label: string;
      file_type: "PDF" | "DOCX" | "ZIP" | "PPTX";
      size: string;
      file?: File;
    }
  ) => void;
  removeResource: (lessonId: string, resourceId: string) => void;
  createBatch: (payload: NewBatchInput) => void;
  registerStudent: (payload: RegisterStudentInput) => void;
  assignStudentToBatch: (batchId: string, studentId: string) => void;
  removeStudentFromBatch: (batchId: string, studentId: string) => void;
  markAttendanceCell: (
    batchId: string,
    studentId: string,
    sessionDate: string
  ) => void;
  recordPayment: (paymentId: string, amountPkr: number) => void;
  createAssignment: (payload: Parameters<typeof assignmentsApi.createAssignment>[1]) => void;
  updateProfile: (payload: { full_name: string; phone: string; city?: string }) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

const FALLBACK_SCOPE: Scope = { role: "student", userId: "prof-hamza" };

export function AppProvider({
  children,
  available3dAssets = [],
}: {
  children: React.ReactNode;
  available3dAssets?: string[];
}) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const scopeRef = useRef<Scope>(FALLBACK_SCOPE);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [messagePeers, setMessagePeers] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<Record<string, QuizQuestion[]>>({});
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [announcements, setAnnouncements] = useState<(Announcement & { is_read: boolean })[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    () => db.notifications.map((n) => ({ ...n }))
  );
  const [announcementCardDismissed, setAnnouncementCardDismissed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const scope: Scope = useMemo(
    () => (session ? { role: session.role, userId: session.userId } : FALLBACK_SCOPE),
    [session]
  );
  useEffect(() => {
    scopeRef.current = scope;
  }, [scope]);

  const pushToast = (title: string, tone: ToastMessage["tone"] = "mint") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    registerToastHandler(pushToast);
    return () => registerToastHandler(null);
  }, []);

  // Bell dropdown items derived from real unread data (announcements,
  // direct messages, grading queue, fee dues) instead of static fixtures.
  const deriveNotifications = (
    p: Profile[],
    anns: (Announcement & { is_read: boolean })[],
    msgs: Message[],
    subs: Submission[],
    pays: Payment[]
  ): NotificationItem[] => {
    const s = scopeRef.current;
    const items: NotificationItem[] = [];
    const annHref =
      s.role === "admin"
        ? "/admin/announcements"
        : s.role === "instructor"
        ? "/instructor/announcements"
        : "/student";
    for (const a of anns.filter((x) => !x.is_read).slice(0, 5)) {
      items.push({
        id: `ann-${a.id}`,
        role: s.role,
        title: `New announcement: ${a.title}`,
        time: a.created_at,
        unread: true,
        href: annHref,
      });
    }
    const senderName = (id: string) =>
      p.find((x) => x.id === id)?.full_name ?? "Someone";
    const seenSenders = new Set<string>();
    for (const m of msgs
      .filter((x) => !x.batch_id && x.is_unread && x.sender_id !== s.userId)
      .slice(0, 5)) {
      if (seenSenders.has(m.sender_id)) continue;
      seenSenders.add(m.sender_id);
      items.push({
        id: `msg-${m.id}`,
        role: s.role,
        title: `New message from ${senderName(m.sender_id)}`,
        time: m.sent_at,
        unread: true,
        href: `${s.role === "student" ? "/student" : s.role === "instructor" ? "/instructor" : "/admin"}/messages`,
      });
    }
    if ((s.role === "admin" || s.role === "instructor") && subs.some((x) => x.status === "submitted")) {
      items.push({
        id: "grade-queue",
        role: s.role,
        title: `${subs.filter((x) => x.status === "submitted").length} submission(s) waiting for grading`,
        time: "Now",
        unread: true,
        href: s.role === "admin" ? "/admin" : "/instructor/grading",
      });
    }
    if (pays.some((x) => x.due_pkr > 0)) {
      items.push({
        id: "fee-dues",
        role: s.role,
        title: "You have pending fee dues",
        time: "Now",
        unread: true,
        href: s.role === "admin" ? "/admin/fees" : "/student/fees",
      });
    }
    return items;
  };

  const applyBootstrap = (d: BootstrapPayload) => {
    setProfiles(d.profiles);
    setMessagePeers(d.peers);
    setCourses(d.courses);
    setBatches(d.batches);
    setEnrollments(d.enrollments);
    setModules(d.modules);
    setLessons(d.lessons);
    setLessonProgress(d.progress);
    setAssignments(d.assignments);
    setSubmissions(d.submissions);
    setPayments(d.payments);
    setAnnouncements(
      d.announcements.map((a) => ({ ...a, batch_id: a.batch_id ?? "" }))
    );
    setMessages(d.messages);
    setCertificates(d.certificates);
    setScheduleEvents(d.schedule);
    setToGradeCount(d.stats.toGradeCount);
    setPendingDues(d.stats.pendingDuesPkr);
    setQuizQuestions(
      Object.fromEntries(
        Object.entries(d.quizQuestions).map(([id, qs]) => [
          id,
          qs.map((q) => ({ ...q, correct_index: q.correct_index ?? -1 })),
        ])
      )
    );
    setNotifications(
      deriveNotifications(
        d.profiles,
        d.announcements,
        d.messages,
        d.submissions,
        d.payments
      )
    );
  };

  const refresh = async () => {
    const s = scopeRef.current;
    // Fast path: single /bootstrap roundtrip when the API supports it.
    if (isSupabaseConfigured()) {
      try {
        const res = await apiFetchClient<{ data: BootstrapPayload }>(
          "/bootstrap"
        );
        applyBootstrap(res.data);
        return;
      } catch {
        // Fall through to the per-endpoint path (older backend deploy).
      }
    }
    // allSettled: one failing endpoint must not blank the whole dashboard.
    const results = await Promise.allSettled([
      studentsApi.listAllProfiles(s),
      messagesApi.listMessagePeers(s),
      coursesApi.listCourses(s),
      batchesApi.listBatches(s),
      analyticsApi.listEnrollments(s),
      modulesApi.listModules(s),
      lessonsApi.listLessons(s),
      progressApi.listLessonProgress(s),
      assignmentsApi.listAssignments(s),
      submissionsApi.listSubmissions(s),
      feesApi.listPayments(s),
      announcementsApi.listAnnouncements(s),
      messagesApi.listMessages(s),
      certificatesApi.listCertificates(s),
      analyticsApi.listScheduleEvents(s),
      analyticsApi.getDashboardStats(s),
    ]);
    const pick = <T,>(i: number, fallback: T): T =>
      results[i].status === "fulfilled"
        ? (results[i] as PromiseFulfilledResult<T>).value
        : fallback;
    const emptyStats = {
      toGradeCount: 0,
      pendingDuesPkr: 0,
    };
    const [
      p,
      peers,
      c,
      b,
      enr,
      mods,
      les,
      prog,
      asg,
      subs,
      pays,
      anns,
      msgs,
      certs,
      sched,
      stats,
    ] = [
      pick(0, [] as Profile[]),
      pick(1, [] as Profile[]),
      pick(2, [] as Course[]),
      pick(3, [] as Batch[]),
      pick(4, [] as Enrollment[]),
      pick(5, [] as Module[]),
      pick(6, [] as Lesson[]),
      pick(7, [] as LessonProgress[]),
      pick(8, [] as Assignment[]),
      pick(9, [] as Submission[]),
      pick(10, [] as Payment[]),
      pick(11, [] as (Announcement & { is_read: boolean })[]),
      pick(12, [] as Message[]),
      pick(13, [] as Certificate[]),
      pick(14, [] as ScheduleEvent[]),
      pick(15, emptyStats as Awaited<ReturnType<typeof analyticsApi.getDashboardStats>>),
    ];

    setProfiles(p);
    setMessagePeers(peers);
    setCourses(c);
    setBatches(b);
    setEnrollments(enr);
    setModules(mods);
    setLessons(les);
    setLessonProgress(prog);
    setAssignments(asg);
    setSubmissions(subs);
    setPayments(pays);
    setAnnouncements(anns);
    setMessages(msgs);
    setCertificates(certs);
    setScheduleEvents(sched);
    setToGradeCount(stats.toGradeCount);
    setPendingDues(stats.pendingDuesPkr);

    // Quiz questions for quiz-type assignments visible to this scope
    const quizIds = asg.filter((a) => a.kind === "quiz").map((a) => a.id);
    const quizEntries = await Promise.all(
      quizIds.map(async (id) => {
        try {
          return [id, await assignmentsApi.listQuizQuestions(id)] as const;
        } catch {
          return [id, [] as QuizQuestion[]] as const;
        }
      })
    );
    setQuizQuestions(Object.fromEntries(quizEntries));

    if (isSupabaseConfigured()) {
      setNotifications(deriveNotifications(p, anns, msgs, subs, pays));
    }
  };

  const [toGradeCount, setToGradeCount] = useState(0);
  const [pendingDues, setPendingDues] = useState(0);

  // Bootstrap: in real mode, /bootstrap returns session identity + all data
  // in ONE roundtrip (replaces /auth/me + 16 calls). Mock mode keeps the
  // cookie-session path.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Only hit the API on protected routes — public pages (/, /login,
      // /register, /verify) must not trigger an authed call (a 401 there
      // would hard-redirect to /login via apiFetch).
      const onProtectedRoute =
        typeof window !== "undefined" &&
        /^\/(student|instructor|admin)(\/|$)/.test(window.location.pathname);
      if (isSupabaseConfigured() && onProtectedRoute) {
        try {
          const res = await apiFetchClient<{ data: BootstrapPayload }>(
            "/bootstrap",
            { toastOnError: false }
          );
          const d = res.data;
          if (d.user && d.profile !== undefined) {
            if (cancelled) return;
            setSession({
              userId: d.user.userId,
              role: d.user.role as Role,
              name: d.user.name,
              email: d.user.email,
              exp: Date.now() + 1000,
            });
            scopeRef.current = {
              role: d.user.role as Role,
              userId: d.user.userId,
            };
            applyBootstrap(d);
            setSessionReady(true);
            return;
          }
        } catch {
          // 401 already redirected to /login by apiFetch; anything else
          // falls through to the session + per-endpoint path below.
        }
      }
      const result = await authApi.getSessionProfile();
      if (cancelled) return;
      if (!result) {
        // No session — middleware should have redirected already; be safe.
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login") && !window.location.pathname.startsWith("/verify") && window.location.pathname !== "/") {
          router.replace("/login");
        }
        setSessionReady(true);
        return;
      }
      setSession({
        userId: result.user.userId,
        role: result.user.role as Role,
        name: result.user.name,
        email: result.user.email,
        exp: Date.now() + 1000,
      });
      scopeRef.current = {
        role: result.user.role as Role,
        userId: result.user.userId,
      };
      try {
        await refresh();
      } catch {
        // Partial data is better than a stuck loading screen.
      }
      if (!cancelled) setSessionReady(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentProfile =
    profiles.find((p) => p.id === session?.userId) ??
    profiles[0] ?? {
      id: session?.userId ?? "",
      full_name: session?.name ?? "",
      email: session?.email ?? "",
      phone: "",
      role: session?.role ?? "student",
      avatar_initials: "?",
      avatar_color: "#2F5BFF",
      city: "",
      joined_at: "",
    };

  const unreadAnnouncementsCount = announcements.filter((a) => !a.is_read).length;

  const unreadDirectMessagesCount = messages.filter(
    (m) =>
      !m.batch_id &&
      m.is_unread &&
      m.sender_id !== session?.userId
  ).length;

  // ---- Actions: call the service layer, then refresh scoped state ----

  const run = (
    fn: () => Promise<unknown>,
    toast?: { title: string; tone?: ToastMessage["tone"] }
  ) => {
    fn()
      .then(() => refresh())
      .then(() => {
        if (toast) pushToast(toast.title, toast.tone);
      })
      .catch((err) => {
        pushToast(
          err instanceof Error && err.message
            ? err.message
            : "Something went wrong. Please try again.",
          "rose"
        );
      });
  };

  const markLessonComplete = (lessonId: string) => {
    run(
      () => progressApi.markLessonComplete(scopeRef.current, lessonId),
      { title: "Lesson marked complete. Progress updated.", tone: "mint" }
    );
  };

  const submitAssignment = (
    assignmentId: string,
    payload: {
      github_url?: string;
      file_name?: string;
      answers?: Record<string, number>;
      file?: File;
    }
  ) => {
    run(
      () => submissionsApi.submitAssignment(scopeRef.current, assignmentId, payload),
      { title: "Assignment submitted for instructor review.", tone: "mint" }
    );
  };

  const gradeSubmission = (submissionId: string, score: number, feedback: string) => {
    run(
      () => submissionsApi.gradeSubmission(scopeRef.current, submissionId, score, feedback),
      { title: `Graded submission (${score} marks). Queue updated.`, tone: "mint" }
    );
  };

  const sendMessage = (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => {
    run(() => messagesApi.sendMessage(scopeRef.current, threadId, body, options));
  };

  const markAnnouncementRead = (announcementId: string) => {
    run(() => announcementsApi.markAnnouncementRead(scopeRef.current, announcementId));
  };

  const createAnnouncement = (payload: AnnouncementFormInput) => {
    run(
      () => announcementsApi.createAnnouncement(scopeRef.current, payload),
      { title: "Announcement posted to batch feed.", tone: "electric" }
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (isSupabaseConfigured()) {
      const s = scopeRef.current;
      void (async () => {
        await Promise.allSettled([
          ...announcements
            .filter((a) => !a.is_read)
            .map((a) => announcementsApi.markAnnouncementRead(s, a.id)),
          ...Array.from(
            new Set(
              messages
                .filter((m) => !m.batch_id && m.is_unread)
                .map((m) => m.thread_id)
                .filter((id) => /^[0-9a-f-]{36}$/i.test(id))
            )
          ).map((cid) =>
            apiFetchClient(`/conversations/${cid}/read`, { method: "POST" })
          ),
        ]);
        await refresh();
      })();
    }
    pushToast("All notifications marked as read.", "electric");
  };

  const toggleCourseStatus = (courseId: string) => {
    run(
      () => coursesApi.toggleCourseStatus(scopeRef.current, courseId),
      { title: "Course visibility updated.", tone: "electric" }
    );
  };

  const assignCourseInstructor = (courseId: string, instructorId: string) => {
    run(
      () => coursesApi.assignCourseInstructor(scopeRef.current, courseId, instructorId),
      { title: "Instructor assignment updated.", tone: "mint" }
    );
  };

  const createCourse = (input: Parameters<typeof coursesApi.createCourse>[1]) => {
    run(
      () => coursesApi.createCourse(scopeRef.current, input),
      { title: "Course created as draft.", tone: "mint" }
    );
  };

  const addLesson = (payload: LessonFormInput & { module_id: string; course_id: string }) => {
    run(
      () => lessonsApi.createLesson(scopeRef.current, payload),
      { title: `Added "${payload.title}" to module.`, tone: "mint" }
    );
  };

  const updateLesson = (lessonId: string, patch: Partial<Lesson>) => {
    run(
      () => lessonsApi.updateLesson(scopeRef.current, lessonId, patch),
      { title: "Lesson details saved.", tone: "mint" }
    );
  };

  const deleteLesson = (lessonId: string) => {
    run(
      () => lessonsApi.deleteLesson(scopeRef.current, lessonId),
      { title: "Lesson removed from module.", tone: "rose" }
    );
  };

  const reorderLesson = (lessonId: string, direction: "up" | "down") => {
    run(() => lessonsApi.reorderLesson(scopeRef.current, lessonId, direction));
  };

  const moveLesson = (lessonId: string, targetIndex: number) => {
    run(() => lessonsApi.moveLesson(scopeRef.current, lessonId, targetIndex));
  };

  const uploadLessonVideo = (lessonId: string, file: File) => {
    run(
      () => lessonsApi.uploadLessonVideo(scopeRef.current, lessonId, file),
      { title: "Video uploaded to lesson.", tone: "mint" }
    );
  };

  const updateCourse = (
    courseId: string,
    patch: Parameters<typeof coursesApi.updateCourse>[2]
  ) => {
    run(
      () => coursesApi.updateCourse(scopeRef.current, courseId, patch),
      { title: "Course details saved.", tone: "mint" }
    );
  };

  const createModule = (courseId: string, title: string) => {
    run(
      () => modulesApi.createModule(scopeRef.current, courseId, title),
      { title: "Module added.", tone: "mint" }
    );
  };

  const renameModule = (moduleId: string, title: string) => {
    run(
      () => modulesApi.renameModule(scopeRef.current, moduleId, title),
      { title: "Module renamed.", tone: "mint" }
    );
  };

  const deleteModule = (moduleId: string) => {
    run(
      () => modulesApi.deleteModule(scopeRef.current, moduleId),
      { title: "Module deleted.", tone: "rose" }
    );
  };

  const reorderModule = (moduleId: string, direction: "up" | "down") => {
    run(() => modulesApi.reorderModule(scopeRef.current, moduleId, direction));
  };

  const attachResource = (
    lessonId: string,
    input: {
      label: string;
      file_type: "PDF" | "DOCX" | "ZIP" | "PPTX";
      size: string;
      file?: File;
    }
  ) => {
    run(
      () => resourcesApi.attachResource(scopeRef.current, lessonId, input),
      { title: "Resource attached to lesson.", tone: "mint" }
    );
  };

  const removeResource = (lessonId: string, resourceId: string) => {
    run(() => resourcesApi.removeResource(scopeRef.current, lessonId, resourceId));
  };

  const createBatch = (payload: NewBatchInput) => {
    run(
      () => batchesApi.createBatch(scopeRef.current, payload),
      { title: `Created batch "${payload.name}".`, tone: "mint" }
    );
  };

  const registerStudent = (payload: RegisterStudentInput) => {
    run(
      () => studentsApi.registerStudent(scopeRef.current, payload),
      { title: "Student registered and enrolled.", tone: "mint" }
    );
  };

  const assignStudentToBatch = (batchId: string, studentId: string) => {
    run(
      () => batchesApi.assignStudentToBatch(scopeRef.current, batchId, studentId),
      { title: "Student added to batch.", tone: "mint" }
    );
  };

  const removeStudentFromBatch = (batchId: string, studentId: string) => {
    run(
      () => batchesApi.removeStudentFromBatch(scopeRef.current, batchId, studentId),
      { title: "Student removed from batch.", tone: "rose" }
    );
  };

  const markAttendanceCell = (batchId: string, studentId: string, sessionDate: string) => {
    run(() => attendanceApi.markAttendance(scopeRef.current, batchId, studentId, sessionDate));
  };

  const recordPayment = (paymentId: string, amountPkr: number) => {
    run(
      () => feesApi.recordPayment(scopeRef.current, paymentId, amountPkr),
      { title: `Recorded payment of PKR ${amountPkr.toLocaleString("en-PK")}.`, tone: "mint" }
    );
  };

  const createAssignment = (payload: Parameters<typeof assignmentsApi.createAssignment>[1]) => {
    run(
      () => assignmentsApi.createAssignment(scopeRef.current, payload),
      { title: "Assignment published to batch.", tone: "electric" }
    );
  };

  const updateProfile = (payload: { full_name: string; phone: string; city?: string }) => {
    run(
      () => studentsApi.updateProfile(scopeRef.current, payload),
      { title: "Profile updated.", tone: "mint" }
    );
  };

  // Local imports aliased to avoid name clashes above
  // (kept at bottom for readability of the action list)
  return (
    <AppContext.Provider
      value={{
        session,
        sessionReady,
        scope,
        available3dAssets,
        currentProfile,
        profiles,
        messagePeers,
        courses,
        batches,
        enrollments,
        modules,
        lessons,
        lessonProgress,
        assignments,
        quizQuestions,
        submissions,
        payments,
        announcements,
        messages,
        certificates,
        scheduleEvents,
        notifications,
        announcementCardDismissed,
        dismissAnnouncementCard: () => setAnnouncementCardDismissed(true),
        searchQuery,
        setSearchQuery,
        toasts,
        pushToast,
        dismissToast,
        toGradeCount,
        pendingDuesTotal: pendingDues,
        unreadAnnouncementsCount,
        unreadDirectMessagesCount,
        refresh,
        markLessonComplete,
        submitAssignment,
        gradeSubmission,
        sendMessage,
        markAnnouncementRead,
        createAnnouncement,
        markAllNotificationsRead,
        toggleCourseStatus,
        assignCourseInstructor,
        createCourse,
        addLesson,
        updateLesson,
        deleteLesson,
        reorderLesson,
        moveLesson,
        uploadLessonVideo,
        updateCourse,
        createModule,
        renameModule,
        deleteModule,
        reorderModule,
        attachResource,
        removeResource,
        createBatch,
        registerStudent,
        assignStudentToBatch,
        removeStudentFromBatch,
        markAttendanceCell,
        recordPayment,
        createAssignment,
        updateProfile,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppProvider");
  }
  return ctx;
}
