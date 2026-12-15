import { Role } from "@/lib/types";

// Central permission map. UI guards use this to hide actions a role cannot
// perform; the real backend must enforce the same rules via RLS/API checks.

export type Permission =
  | "student:register"
  | "student:view-all"
  | "registration:review"
  | "batch:create"
  | "batch:manage"
  | "attendance:mark"
  | "fee:record"
  | "fee:view-all"
  | "course:create"
  | "course:publish"
  | "course:assign-instructor"
  | "lesson:edit"
  | "module:manage"
  | "resource:attach"
  | "assignment:create"
  | "quiz:create"
  | "submission:grade"
  | "announcement:post"
  | "announcement:post-any-batch"
  | "certificate:view-own"
  | "certificate:view-all"
  | "message:send"
  | "analytics:view"
  | "portal:view"
  | "enrollment:request"
  | "profile:edit-own"
  | "receipt:download";

const ALL: Permission[] = [
  "student:register",
  "student:view-all",
  "registration:review",
  "batch:create",
  "batch:manage",
  "attendance:mark",
  "fee:record",
  "fee:view-all",
  "course:create",
  "course:publish",
  "course:assign-instructor",
  "lesson:edit",
  "module:manage",
  "resource:attach",
  "assignment:create",
  "quiz:create",
  "submission:grade",
  "announcement:post",
  "announcement:post-any-batch",
  "certificate:view-own",
  "certificate:view-all",
  "message:send",
  "analytics:view",
  "profile:edit-own",
  "receipt:download",
];

const INSTRUCTOR: Permission[] = [
  "course:create",
  "lesson:edit",
  "module:manage",
  "resource:attach",
  "assignment:create",
  "quiz:create",
  "submission:grade",
  "announcement:post",
  "message:send",
  "profile:edit-own",
  "analytics:view",
];

const STUDENT: Permission[] = [
  "portal:view",
  "enrollment:request",
  "certificate:view-own",
  "message:send",
  "profile:edit-own",
];

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  admin: new Set(ALL),
  instructor: new Set(INSTRUCTOR),
  student: new Set(STUDENT),
};

export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  instructor: "/instructor",
  student: "/student",
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

// Sidebar navigation is generated from this map so a role never sees links
// it cannot open.
export type NavSpec = {
  permission: Permission;
  href: string;
  label: string;
};

export const NAV_BY_ROLE: Record<Role, NavSpec[]> = {
  admin: [
    { permission: "analytics:view", href: "/admin", label: "Dashboard" },
    { permission: "student:view-all", href: "/admin/students", label: "Students" },
    { permission: "course:assign-instructor", href: "/admin/instructors", label: "Instructors" },
    { permission: "registration:review", href: "/admin/requests", label: "Requests" },
    { permission: "batch:manage", href: "/admin/batches", label: "Batches" },
    { permission: "fee:record", href: "/admin/fees", label: "Fees" },
    { permission: "course:create", href: "/admin/courses", label: "Courses" },
    { permission: "announcement:post-any-batch", href: "/admin/announcements", label: "Announcements" },
    { permission: "message:send", href: "/admin/messages", label: "Messages" },
  ],
  instructor: [
    { permission: "analytics:view", href: "/instructor", label: "Dashboard" },
    { permission: "course:create", href: "/instructor/courses", label: "Courses" },
    { permission: "assignment:create", href: "/instructor/assignments", label: "Assignments" },
    { permission: "submission:grade", href: "/instructor/grading", label: "Grading" },
    { permission: "announcement:post", href: "/instructor/announcements", label: "Announcements" },
    { permission: "message:send", href: "/instructor/messages", label: "Messages" },
  ],
  student: [
    { permission: "portal:view", href: "/student", label: "Dashboard" },
    { permission: "portal:view", href: "/student/classes", label: "My Classes" },
    { permission: "enrollment:request", href: "/student/browse", label: "Browse courses" },
    { permission: "portal:view", href: "/student/schedule", label: "Schedule" },
    { permission: "portal:view", href: "/student/assignments", label: "Assignments" },
    { permission: "portal:view", href: "/student/fees", label: "Fees" },
    { permission: "message:send", href: "/student/messages", label: "Messages" },
    { permission: "certificate:view-own", href: "/student/certificate", label: "Certificate" },
  ],
};
