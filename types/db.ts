// Shared row types matching the future Supabase/Postgres tables.
// Service functions in /lib/api return these shapes; pages never touch the
// mock store directly.

import { Role } from "@/lib/types";

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  avatar_initials: string;
  avatar_color: string;
  city: string;
  joined_at: string;
};

export type CourseRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  tag: string;
  description: string;
  duration_label: string;
  modules_count: number;
  projects_count: number;
  fee_pkr: number;
  instalments_count: number;
  next_batch_date: string;
  seats_left: number;
  status: "Published" | "Draft";
  instructor_id: string;
  thumbnail_url?: string;
  created_by?: string;
};

export type BatchRow = {
  id: string;
  name: string;
  course_id: string;
  instructor_id: string;
  start_date: string;
  timing: string;
  capacity: number;
  student_count: number;
  attendance_pct: number;
  completion_pct: number;
  is_active: boolean;
};

export type EnrollmentRow = {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  enrolled_at: string;
  progress_pct: number;
  lessons_completed: number;
  lessons_total: number;
  level: string;
  attendance_pct: number;
};

export type ModuleRow = {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
};

export type LessonRow = {
  id: string;
  module_id: string;
  course_id: string;
  lesson_number: number;
  title: string;
  type: "Video" | "Notes" | "Code";
  duration: string;
  order_index: number;
  video_source: "file" | "url" | "none";
  video_url: string;
  overview: string;
  due_label?: string;
  status: "Draft" | "Published";
};

export type LessonResourceRow = {
  id: string;
  lesson_id: string;
  label: string;
  file_type: string;
  size: string;
  url?: string;
};

export type LessonProgressRow = {
  id: string;
  student_id: string;
  lesson_id: string;
  status: "completed" | "in_progress" | "upcoming";
  completed_at?: string;
};

export type AttendanceStatus = "present" | "absent" | "late";

export type AttendanceSessionRow = {
  id: string;
  batch_id: string;
  student_id: string;
  session_date: string;
  status: AttendanceStatus;
};

export type FeePlanRow = {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  plan: "full" | "installment" | "pending";
  total_pkr: number;
  instalments_count: number;
};

export type PaymentRow = {
  id: string;
  receipt_no: string;
  student_id: string;
  batch_id: string;
  instalment_label: string;
  amount_pkr: number;
  paid_pkr: number;
  due_pkr: number;
  due_date: string;
  paid_at?: string;
  status: "Paid" | "Installment plan" | "Pending dues";
};

export type QuizQuestionRow = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
};

export type AssignmentRow = {
  id: string;
  course_id: string;
  batch_id: string;
  module_id?: string;
  kind: "assignment" | "quiz";
  title: string;
  module_name: string;
  instructions: string;
  due_date: string;
  due_at?: string;
  max_marks: number;
  pass_mark: number;
  required_for_certificate: boolean;
  submission_type: "file" | "github" | "both";
  time_limit_minutes?: number;
  created_by?: string;
};

export type SubmissionRow = {
  id: string;
  assignment_id: string;
  student_id: string;
  status: "not_submitted" | "submitted" | "graded";
  github_url?: string;
  file_name?: string;
  submitted_at?: string;
  score?: number;
  feedback?: string;
  answers?: Record<string, number>;
};

export type CertificateRow = {
  id: string;
  certificate_code: string;
  student_id: string;
  student_name: string;
  course_title: string;
  batch_name: string;
  issue_date: string;
  instructor_name: string;
  grade: string;
};

export type ConversationRow = {
  id: string;
  kind: "direct" | "batch";
  batch_id?: string;
  participant_ids: string[];
};

export type MessageRow = {
  id: string;
  thread_id: string;
  sender_id: string;
  recipient_id?: string;
  batch_id?: string;
  body: string;
  sent_at: string;
  is_unread?: boolean;
};

export type AnnouncementRow = {
  id: string;
  batch_id: string;
  author_id: string;
  title: string;
  body: string;
  tag: string;
  live_link?: string;
  created_at: string;
  read_count: number;
  total_recipients: number;
};

export type AnnouncementReadRow = {
  announcement_id: string;
  user_id: string;
  read_at: string;
};
