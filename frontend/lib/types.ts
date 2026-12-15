export type Role = "student" | "instructor" | "admin";

export type Profile = {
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

export type CourseCategory = "Development" | "Design" | "Data" | "Security";

export type CourseIllustration =
  | "code-blocks"
  | "laptop"
  | "pen-tool"
  | "chart-cube"
  | "shield";

export type Course = {
  id: string;
  slug: string;
  title: string;
  category: CourseCategory;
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
  illustration: CourseIllustration;
  topics: string[];
  schedule_summary: string;
  thumbnail_url?: string;
  created_by?: string;
};

export type Batch = {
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

export type Enrollment = {
  id: string;
  student_id: string;
  batch_id: string;
  course_id: string;
  enrolled_at: string;
  progress_pct: number;
  lessons_completed: number;
  lessons_total: number;
  level: "Beginner" | "Intermediate" | "Advanced";
  attendance_pct: number;
};

export type Module = {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
};

export type LessonType = "Video" | "Notes" | "Code";

export type LessonResource = {
  id: string;
  label: string;
  file_type: "PDF" | "DOCX" | "ZIP" | "PPTX";
  size: string;
};

export type LessonVideoSource = "file" | "url" | "none";

export type Lesson = {
  id: string;
  module_id: string;
  course_id: string;
  lesson_number: number;
  title: string;
  type: LessonType;
  duration: string;
  order_index: number;
  video_source: LessonVideoSource;
  video_url: string;
  overview: string;
  due_label?: string;
  status: "Draft" | "Published";
  resources: LessonResource[];
};

export type LessonProgress = {
  id: string;
  student_id: string;
  lesson_id: string;
  status: "completed" | "in_progress" | "upcoming";
  completed_at?: string;
};

export type AssignmentKind = "assignment" | "quiz";

export type Assignment = {
  id: string;
  course_id: string;
  batch_id: string;
  module_id?: string;
  kind: AssignmentKind;
  title: string;
  module_name: string;
  due_date: string;
  max_score: number;
  pass_mark: number;
  required_for_certificate: boolean;
  submission_type: "file" | "github" | "both";
  time_limit_minutes?: number;
  instructions: string;
};

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
};

export type QuizQuestionMap = Record<string, QuizQuestion[]>; // keyed by assignment id

export type SubmissionStatus = "not_submitted" | "submitted" | "graded";

export type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  status: SubmissionStatus;
  github_url?: string;
  file_name?: string;
  submitted_at?: string;
  score?: number;
  feedback?: string;
  answers?: Record<string, number>; // quiz: questionId -> chosen option index
};

export type PaymentStatus = "Paid" | "Installment plan" | "Pending dues";

export type Payment = {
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
  status: PaymentStatus;
};

export type Announcement = {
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
  is_read?: boolean;
};

export type Message = {
  id: string;
  thread_id: string;
  sender_id: string;
  recipient_id?: string;
  batch_id?: string;
  body: string;
  sent_at: string;
  is_unread?: boolean;
};

export type Certificate = {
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

export type ScheduleEvent = {
  id: string;
  batch_id: string;
  course_title: string;
  title: string;
  day_index: number; // 0=SUN ... 6=SAT
  date_num: number;
  start_hour: number; // e.g. 9 for 09:00
  duration_hours: number;
  kind: "live" | "deadline" | "lab" | "review";
  join_url?: string;
  instructor_name: string;
  room_label: string;
};

export type AttendanceStatus = "present" | "absent" | "late" | "unmarked";

export type AttendanceSession = {
  date: string;
  status: AttendanceStatus;
};

export type AttendanceRecord = {
  batch_id: string;
  student_id: string;
  sessions: AttendanceSession[];
};

export type NotificationItem = {
  id: string;
  role: Role;
  title: string;
  time: string;
  unread: boolean;
  href: string;
};

export type PaymentRequestStatus = "pending" | "approved" | "declined";

export type PaymentRequest = {
  id: string;
  payment_id: string;
  student_id: string;
  student_name?: string;
  receipt_no?: string;
  instalment_label?: string;
  amount_pkr: number;
  note: string;
  reference?: string;
  status: PaymentRequestStatus;
  created_at: string;
  reviewed_at?: string;
};
