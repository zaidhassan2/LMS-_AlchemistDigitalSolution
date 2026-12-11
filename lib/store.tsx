"use client";

import React, { createContext, useContext, useState } from "react";
import {
  ACADEMY_STATS,
  ASSIGNMENTS,
  BATCHES,
  CERTIFICATES,
  COURSES,
  ENROLLMENTS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ATTENDANCE,
  INITIAL_LESSON_PROGRESS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_SUBMISSIONS,
  LESSONS,
  MODULES,
  PROFILES,
  SCHEDULE_EVENTS,
} from "./mock-data";
import {
  Announcement,
  Assignment,
  AttendanceRecord,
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
  Role,
  ScheduleEvent,
  Submission,
} from "./types";

type ToastMessage = {
  id: string;
  title: string;
  tone: "mint" | "electric" | "rose";
};

type AppContextValue = {
  available3dAssets: string[];
  activeRole: Role;
  setActiveRole: (role: Role) => void;
  currentProfile: Profile;
  profiles: Profile[];
  courses: Course[];
  batches: Batch[];
  enrollments: Enrollment[];
  modules: Module[];
  lessons: Lesson[];
  lessonProgress: LessonProgress[];
  assignments: Assignment[];
  submissions: Submission[];
  payments: Payment[];
  announcements: Announcement[];
  messages: Message[];
  certificates: Certificate[];
  scheduleEvents: ScheduleEvent[];
  attendance: AttendanceRecord[];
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

  // Actions
  markLessonComplete: (lessonId: string) => void;
  submitAssignment: (
    assignmentId: string,
    payload: { github_url?: string; file_name?: string }
  ) => void;
  gradeSubmission: (submissionId: string, score: number, feedback: string) => void;
  sendMessage: (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => void;
  markAnnouncementRead: (announcementId: string) => void;
  createAnnouncement: (payload: {
    batch_id: string;
    title: string;
    body: string;
    live_link?: string;
    tag?: string;
  }) => void;
  markAllNotificationsRead: (role: Role) => void;
  toggleCourseStatus: (courseId: string) => void;
  assignCourseInstructor: (courseId: string, instructorId: string) => void;
  addLessonToModule: (payload: {
    course_id: string;
    module_id: string;
    title: string;
    type: Lesson["type"];
    duration: string;
    video_url: string;
    overview: string;
    resource_label?: string;
  }) => void;
  updateLesson: (lessonId: string, patch: Partial<Lesson>) => void;
  deleteLesson: (lessonId: string) => void;
  reorderLesson: (lessonId: string, direction: "up" | "down") => void;
  createBatch: (payload: {
    name: string;
    course_id: string;
    instructor_id: string;
    start_date: string;
    timing: string;
  }) => void;
  toggleAttendanceCell: (
    batchId: string,
    studentId: string,
    sessionIndex: number
  ) => void;
  recordPayment: (paymentId: string, amountPkr: number) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  available3dAssets = [],
}: {
  children: React.ReactNode;
  available3dAssets?: string[];
}) {
  const [activeRole, setActiveRole] = useState<Role>("student");
  const [profiles] = useState<Profile[]>(PROFILES);
  const [courses, setCourses] = useState<Course[]>(COURSES);
  const [batches, setBatches] = useState<Batch[]>(BATCHES);
  const [enrollments, setEnrollments] = useState<Enrollment[]>(ENROLLMENTS);
  const [modules] = useState<Module[]>(MODULES);
  const [lessons, setLessons] = useState<Lesson[]>(LESSONS);
  const [lessonProgress, setLessonProgress] =
    useState<LessonProgress[]>(INITIAL_LESSON_PROGRESS);
  const [assignments] = useState<Assignment[]>(ASSIGNMENTS);
  const [submissions, setSubmissions] =
    useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [payments, setPayments] = useState<Payment[]>(INITIAL_PAYMENTS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(
    INITIAL_ANNOUNCEMENTS
  );
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [certificates] = useState<Certificate[]>(CERTIFICATES);
  const [scheduleEvents] = useState<ScheduleEvent[]>(SCHEDULE_EVENTS);
  const [attendance, setAttendance] =
    useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [announcementCardDismissed, setAnnouncementCardDismissed] =
    useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [gradedDelta, setGradedDelta] = useState(0);
  const [paidDeltaPkr, setPaidDeltaPkr] = useState(0);

  const currentProfile =
    profiles.find((p) => p.role === activeRole) ?? profiles[0];

  const pushToast = (
    title: string,
    tone: ToastMessage["tone"] = "mint"
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const dismissAnnouncementCard = () => setAnnouncementCardDismissed(true);

  const toGradeCount = Math.max(
    0,
    ACADEMY_STATS.baseInstructorToGradeCount - gradedDelta
  );

  const pendingDuesTotal = Math.max(
    0,
    ACADEMY_STATS.basePendingDuesPkr - paidDeltaPkr
  );

  const unreadAnnouncementsCount = announcements.filter((a) => !a.is_read).length;

  const unreadDirectMessagesCount = messages.filter(
    (m) => !m.batch_id && m.is_unread && m.sender_id !== currentProfile.id
  ).length;

  const markLessonComplete = (lessonId: string) => {
    const alreadyDone = lessonProgress.some(
      (lp) => lp.lesson_id === lessonId && lp.status === "completed"
    );
    if (alreadyDone) return;

    setLessonProgress((prev) => {
      const exists = prev.some((lp) => lp.lesson_id === lessonId);
      if (exists) {
        return prev.map((lp) =>
          lp.lesson_id === lessonId
            ? { ...lp, status: "completed", completed_at: "11 Dec 2026" }
            : lp
        );
      }
      return [
        ...prev,
        {
          id: `lp-${Date.now()}`,
          student_id: "prof-hamza",
          lesson_id: lessonId,
          status: "completed",
          completed_at: "11 Dec 2026",
        },
      ];
    });

    const targetLesson = lessons.find((l) => l.id === lessonId);
    if (targetLesson) {
      setEnrollments((prev) =>
        prev.map((enr) => {
          if (
            enr.student_id === "prof-hamza" &&
            enr.course_id === targetLesson.course_id
          ) {
            const nextCompleted = Math.min(
              enr.lessons_total,
              enr.lessons_completed + 1
            );
            const nextPct = Math.round(
              (nextCompleted / enr.lessons_total) * 100
            );
            return {
              ...enr,
              lessons_completed: nextCompleted,
              progress_pct: nextPct,
            };
          }
          return enr;
        })
      );
    }

    pushToast("Lesson marked complete. Progress updated.", "mint");
  };

  const submitAssignment = (
    assignmentId: string,
    payload: { github_url?: string; file_name?: string }
  ) => {
    setSubmissions((prev) => {
      const existing = prev.find(
        (s) => s.assignment_id === assignmentId && s.student_id === "prof-hamza"
      );
      if (existing) {
        return prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                status: "submitted",
                github_url: payload.github_url,
                file_name: payload.file_name,
                submitted_at: "11 Dec 2026 · Just now",
              }
            : s
        );
      }
      return [
        ...prev,
        {
          id: `sub-${Date.now()}`,
          assignment_id: assignmentId,
          student_id: "prof-hamza",
          status: "submitted",
          github_url: payload.github_url,
          file_name: payload.file_name,
          submitted_at: "11 Dec 2026 · Just now",
        },
      ];
    });
    pushToast("Assignment submitted for instructor review.", "mint");
  };

  const gradeSubmission = (
    submissionId: string,
    score: number,
    feedback: string
  ) => {
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? { ...s, status: "graded", score, feedback }
          : s
      )
    );
    setGradedDelta((d) => d + 1);
    pushToast(`Graded submission (${score}/10). Queue updated.`, "mint");
  };

  const sendMessage = (
    threadId: string,
    body: string,
    options?: { batch_id?: string; recipient_id?: string }
  ) => {
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      thread_id: threadId,
      sender_id: currentProfile.id,
      batch_id: options?.batch_id,
      recipient_id: options?.recipient_id,
      body,
      sent_at: "Just now",
      is_unread: false,
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const markAnnouncementRead = (announcementId: string) => {
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === announcementId ? { ...a, is_read: true } : a))
    );
  };

  const createAnnouncement = (payload: {
    batch_id: string;
    title: string;
    body: string;
    live_link?: string;
    tag?: string;
  }) => {
    const targetBatch = batches.find((b) => b.id === payload.batch_id);
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      batch_id: payload.batch_id,
      author_id: currentProfile.id,
      title: payload.title,
      body: payload.body,
      tag: payload.tag || (payload.live_link ? "LIVE CLASS" : "UPDATE"),
      live_link: payload.live_link || undefined,
      created_at: "11 Dec 2026 · Just now",
      read_count: 1,
      total_recipients: targetBatch?.student_count ?? 24,
      is_read: false,
    };
    setAnnouncements((prev) => [newAnn, ...prev]);
    pushToast("Announcement posted to batch feed.", "electric");
  };

  const markAllNotificationsRead = (role: Role) => {
    setNotifications((prev) =>
      prev.map((n) => (n.role === role ? { ...n, unread: false } : n))
    );
    pushToast("All notifications marked as read.", "electric");
  };

  const toggleCourseStatus = (courseId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? { ...c, status: c.status === "Published" ? "Draft" : "Published" }
          : c
      )
    );
    pushToast("Course visibility updated.", "electric");
  };

  const assignCourseInstructor = (courseId: string, instructorId: string) => {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId ? { ...c, instructor_id: instructorId } : c
      )
    );
    pushToast("Instructor assignment updated.", "mint");
  };

  const addLessonToModule = (payload: {
    course_id: string;
    module_id: string;
    title: string;
    type: Lesson["type"];
    duration: string;
    video_url: string;
    overview: string;
    resource_label?: string;
  }) => {
    const courseLessons = lessons.filter(
      (l) => l.course_id === payload.course_id
    );
    const nextNum =
      courseLessons.reduce((max, l) => Math.max(max, l.lesson_number), 0) + 1;
    const newLesson: Lesson = {
      id: `lesson-${Date.now()}`,
      module_id: payload.module_id,
      course_id: payload.course_id,
      lesson_number: nextNum,
      title: payload.title,
      type: payload.type,
      duration: payload.duration || "30 min",
      order_index: courseLessons.length + 1,
      video_url:
        payload.video_url || `https://forgeline.edu.pk/streams/${nextNum}`,
      overview: payload.overview || "Lesson materials and practical exercises.",
      due_label: "Upcoming",
      resources: payload.resource_label
        ? [
            {
              id: `res-${Date.now()}`,
              label: payload.resource_label,
              file_type: "PDF",
              size: "1.2 MB",
            },
          ]
        : [],
    };
    setLessons((prev) => [...prev, newLesson]);
    pushToast(`Added "${payload.title}" to module.`, "mint");
  };

  const updateLesson = (lessonId: string, patch: Partial<Lesson>) => {
    setLessons((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, ...patch } : l))
    );
    pushToast("Lesson details saved.", "mint");
  };

  const deleteLesson = (lessonId: string) => {
    setLessons((prev) => prev.filter((l) => l.id !== lessonId));
    pushToast("Lesson removed from module.", "rose");
  };

  const reorderLesson = (lessonId: string, direction: "up" | "down") => {
    setLessons((prev) => {
      const target = prev.find((l) => l.id === lessonId);
      if (!target) return prev;
      const moduleLessons = prev
        .filter((l) => l.module_id === target.module_id)
        .sort((a, b) => a.order_index - b.order_index);
      const idx = moduleLessons.findIndex((l) => l.id === lessonId);
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= moduleLessons.length) return prev;

      const currentOrder = moduleLessons[idx].order_index;
      const swapOrder = moduleLessons[swapIdx].order_index;
      const swapId = moduleLessons[swapIdx].id;

      return prev.map((l) => {
        if (l.id === lessonId) return { ...l, order_index: swapOrder };
        if (l.id === swapId) return { ...l, order_index: currentOrder };
        return l;
      });
    });
  };

  const createBatch = (payload: {
    name: string;
    course_id: string;
    instructor_id: string;
    start_date: string;
    timing: string;
  }) => {
    const newBatch: Batch = {
      id: `batch-${Date.now()}`,
      name: payload.name,
      course_id: payload.course_id,
      instructor_id: payload.instructor_id,
      start_date: payload.start_date,
      timing: payload.timing,
      student_count: 14,
      attendance_pct: 100,
      completion_pct: 0,
      is_active: true,
    };
    setBatches((prev) => [newBatch, ...prev]);
    pushToast(`Created batch "${payload.name}".`, "mint");
  };

  const toggleAttendanceCell = (
    batchId: string,
    studentId: string,
    sessionIndex: number
  ) => {
    setAttendance((prev) =>
      prev.map((rec) => {
        if (rec.batch_id === batchId && rec.student_id === studentId) {
          const updated = [...rec.sessions];
          updated[sessionIndex] = !updated[sessionIndex];
          return { ...rec, sessions: updated };
        }
        return rec;
      })
    );
  };

  const recordPayment = (paymentId: string, amountPkr: number) => {
    setPayments((prev) =>
      prev.map((p) => {
        if (p.id !== paymentId) return p;
        const applied = Math.min(p.due_pkr, amountPkr);
        const newPaid = p.paid_pkr + applied;
        const newDue = Math.max(0, p.due_pkr - applied);
        return {
          ...p,
          paid_pkr: newPaid,
          due_pkr: newDue,
          paid_at: "11 Dec 2026",
          status: newDue === 0 ? "Paid" : "Installment plan",
        };
      })
    );
    setPaidDeltaPkr((prev) => prev + amountPkr);
    pushToast(`Recorded payment of PKR ${amountPkr.toLocaleString("en-PK")}.`, "mint");
  };

  return (
    <AppContext.Provider
      value={{
        available3dAssets,
        activeRole,
        setActiveRole,
        currentProfile,
        profiles,
        courses,
        batches,
        enrollments,
        modules,
        lessons,
        lessonProgress,
        assignments,
        submissions,
        payments,
        announcements,
        messages,
        certificates,
        scheduleEvents,
        attendance,
        notifications,
        announcementCardDismissed,
        dismissAnnouncementCard,
        searchQuery,
        setSearchQuery,
        toasts,
        pushToast,
        dismissToast,
        toGradeCount,
        pendingDuesTotal,
        unreadAnnouncementsCount,
        unreadDirectMessagesCount,
        markLessonComplete,
        submitAssignment,
        gradeSubmission,
        sendMessage,
        markAnnouncementRead,
        createAnnouncement,
        markAllNotificationsRead,
        toggleCourseStatus,
        assignCourseInstructor,
        addLessonToModule,
        updateLesson,
        deleteLesson,
        reorderLesson,
        createBatch,
        toggleAttendanceCell,
        recordPayment,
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
