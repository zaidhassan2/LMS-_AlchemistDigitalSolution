// In-memory mock database. This is the ONLY place mock rows live; every
// /lib/api/* service reads and writes through `db` with a fake network delay.
// When the Express API / Supabase backend lands, services swap their bodies
// for fetch calls against /lib/api/client.ts — signatures stay identical.

import {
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
} from "../mock-data";
import {
  Announcement,
  Assignment,
  AttendanceRecord,
  AttendanceSession,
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
  ScheduleEvent,
  Submission,
} from "../types";

const ATTENDANCE_DATES = [
  "01 Dec 2026",
  "04 Dec 2026",
  "07 Dec 2026",
  "09 Dec 2026",
  "11 Dec 2026",
  "13 Dec 2026",
];

function seedAttendance(): AttendanceRecord[] {
  return INITIAL_ATTENDANCE.map((rec) => ({
    batch_id: rec.batch_id,
    student_id: rec.student_id,
    sessions: rec.sessions.map(
      (present, i): AttendanceSession => ({
        date: ATTENDANCE_DATES[i] ?? `Session ${i + 1}`,
        status: present ? "present" : "absent",
      })
    ),
  }));
}

function seedLessons(): Lesson[] {
  return LESSONS.map((l) => ({
    ...l,
    resources: l.resources.map((r) => ({ ...r })),
    video_source: l.video_url.startsWith("http") ? "url" : "none",
    status: "Published" as const,
  }));
}

function seedAssignments(): Assignment[] {
  return ASSIGNMENTS.map((a) => ({
    ...a,
    kind: "assignment" as const,
    module_id: undefined,
    pass_mark: Math.round(a.max_score * 0.5),
    required_for_certificate: a.id === "asg-1",
    submission_type: "both" as const,
  }));
}

export const db = {
  profiles: PROFILES.map((p) => ({ ...p })),
  courses: COURSES.map((c) => ({ ...c })),
  batches: BATCHES.map((b) => ({ ...b, capacity: 30 })),
  enrollments: ENROLLMENTS.map((e) => ({ ...e })),
  modules: MODULES.map((m) => ({ ...m })),
  lessons: seedLessons(),
  lessonProgress: INITIAL_LESSON_PROGRESS.map((p) => ({ ...p })),
  assignments: seedAssignments(),
  quizQuestions: [] as unknown as Record<string, QuizQuestion[]>,
  submissions: INITIAL_SUBMISSIONS.map((s) => ({ ...s })),
  payments: INITIAL_PAYMENTS.map((p) => ({ ...p })),
  announcements: INITIAL_ANNOUNCEMENTS.map((a) => ({ ...a })),
  announcementReads: [] as { announcement_id: string; user_id: string; read_at: string }[],
  messages: INITIAL_MESSAGES.map((m) => ({ ...m })),
  certificates: CERTIFICATES.map((c) => ({ ...c })),
  scheduleEvents: SCHEDULE_EVENTS.map((e) => ({ ...e })),
  attendance: seedAttendance(),
  notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
};

export type DB = typeof db;
export type { Profile, Course, Batch, Enrollment, Module, Lesson, LessonProgress, Assignment, Submission, Payment, Announcement, Message, Certificate, ScheduleEvent, NotificationItem, AttendanceRecord, QuizQuestion };
