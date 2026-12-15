"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Compass,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Layers,
  LogOut,
  LucideIcon,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Search,
  Settings,
  Sparkles,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { can, NAV_BY_ROLE } from "@/lib/auth/permissions";
import { logout as apiLogout } from "@/lib/api/auth";
import { Role } from "@/lib/types";
import { ArrowCircle, IconButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badges";
import { Drawer, Popover } from "@/components/ui/Overlays";
import { ProgressRing } from "@/components/data/Progress";
import { formatPKR } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  badgeTone?: "volt" | "electric";
};

function BrandMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/" aria-label="Forgeline Academy home" className="inline-flex items-center gap-2.5 group">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-mark.svg"
        alt="Forgeline Academy"
        className="w-8 h-8 rounded-[10px] shrink-0"
      />
      {!collapsed && (
        <span className="font-display text-[18px] font-bold tracking-tight text-electric">
          Forgeline
        </span>
      )}
    </Link>
  );
}

function PromoCard({
  role,
  pendingDuesTotal,
  toGradeCount,
  nextBatch,
  collapsed,
}: {
  role: Role;
  pendingDuesTotal: number;
  toGradeCount: number;
  nextBatch?: { name: string; start_date: string };
  collapsed: boolean;
}) {
  if (collapsed) return null;

  const content =
    role === "student"
      ? nextBatch
        ? {
            text: `${nextBatch.name} starts ${nextBatch.start_date}. View your classes →`,
            href: "/student/classes",
            label: "View classes",
          }
        : {
            text: "New batches open regularly. View your classes →",
            href: "/student/classes",
            label: "View classes",
          }
      : role === "admin"
      ? {
          text: `${formatPKR(pendingDuesTotal)} in dues pending. Review fees →`,
          href: "/admin/fees",
          label: "Review pending fees",
        }
      : {
          text: `${toGradeCount} submissions waiting. Open grading →`,
          href: "/instructor/grading",
          label: "Open grading queue",
        };

  return (
    <Link
      href={content.href}
      aria-label={content.label}
      data-surface="dark"
      className="group block rounded-[20px] bg-ink text-white p-4 mt-4 transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="w-7 h-7 rounded-pill bg-volt text-ink inline-flex items-center justify-center">
          <Sparkles size={15} strokeWidth={2} />
        </span>
        <ArrowCircle tone="volt" size="sm" rotateOnGroupHover />
      </div>
      <p className="text-[13px] font-medium leading-snug text-white/90">
        {content.text}
      </p>
    </Link>
  );
}

const NAV_ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Students: Users,
  Instructors: UserCog,
  Requests: UserCheck,
  Batches: Layers,
  Fees: CreditCard,
  Courses: GraduationCap,
  Announcements: Megaphone,
  Messages: MessageSquare,
  Assignments: CheckSquare,
  Grading: FileCheck2,
  "My Classes": BookOpen,
  "Browse courses": Compass,
  Schedule: Calendar,
  Certificate: Award,
  Profile: Settings,
};

export function AppShell({
  role,
  title,
  dateLabel,
  rightWidget,
  children,
}: {
  role: Role;
  title: string;
  dateLabel?: string;
  rightWidget?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    session,
    sessionReady,
    scope,
    enrollments,
    courses,
    batches,
    notifications,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    toGradeCount,
    pendingDuesTotal,
    unreadAnnouncementsCount,
    unreadDirectMessagesCount,
    currentProfile,
    payments,
    bootstrapError,
    retryBootstrap,
    pendingRegistrationsCount,
  } = useAppStore();

  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const activeProfile = currentProfile;

  const roleNotifications = notifications.filter(
    (n) => n.role === (session?.role ?? role)
  );
  const unreadBellCount = roleNotifications.filter((n) => n.unread).length;

  // Sidebar navigation is generated from the permission map: a role never sees
  // links it cannot open.
  const navItems: NavItem[] = NAV_BY_ROLE[role]
    .filter((item) => can(scope.role, item.permission))
    .map((item) => {
      const icon = NAV_ICONS[item.label] ?? LayoutDashboard;
      const badge =
        item.href === "/instructor/grading" || item.href === "/admin"
          ? toGradeCount > 0
            ? toGradeCount
            : undefined
          : item.href === "/admin/fees"
          ? pendingDuesTotal > 0
            ? "Dues"
            : undefined
          : item.href === "/admin/requests"
          ? pendingRegistrationsCount > 0
            ? pendingRegistrationsCount
            : undefined
          : item.href === "/student/messages" || item.href === "/instructor/messages" || item.href === "/admin/messages"
          ? unreadDirectMessagesCount +
            (role === "student" ? unreadAnnouncementsCount : 0) >
            0
            ? unreadDirectMessagesCount +
              (role === "student" ? unreadAnnouncementsCount : 0)
            : undefined
          : item.href === "/student/classes"
          ? "New"
          : undefined;
      const badgeTone =
        item.href === "/admin/fees" || item.href === "/instructor/grading"
          ? ("volt" as const)
          : ("volt" as const);
      return {
        href: item.href,
        label: item.label,
        icon,
        badge,
        badgeTone,
      };
    });

  const isNavActive = (href: string) => {
    if (href === "/student" || href === "/instructor" || href === "/admin") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  // Profile panel progress rings — computed from real store data only.
  type Ring = { value: number; label: string; sublabel: string; large: boolean };
  const avg = (xs: number[]) =>
    xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;

  const studentRings: Ring[] = enrollments.slice(0, 3).map((e) => {
    const course = courses.find((c) => c.id === e.course_id);
    return {
      value: e.progress_pct,
      label: course?.title ?? "Course",
      sublabel: `${e.lessons_completed}/${e.lessons_total} lessons`,
      large: false,
    };
  });
  if (studentRings[1]) studentRings[1] = { ...studentRings[1], large: true };

  const myBatches =
    role === "instructor"
      ? batches.filter((b) => b.instructor_id === activeProfile.id)
      : batches;

  const instructorRings: Ring[] = [
    {
      value: avg(myBatches.map((b) => b.completion_pct)),
      label: "Completion",
      sublabel: "My batches",
      large: false,
    },
    {
      value: avg(myBatches.map((b) => b.attendance_pct)),
      label: "Attendance",
      sublabel: "My batches",
      large: true,
    },
    {
      value: myBatches.reduce((s, b) => s + b.student_count, 0),
      label: "Students",
      sublabel: "Enrolled",
      large: false,
    },
  ];

  const totalPaid = payments.reduce((s, p) => s + (p.paid_pkr ?? 0), 0);
  const totalDue = payments.reduce((s, p) => s + (p.amount_pkr ?? 0), 0);
  const adminRings: Ring[] = [
    {
      value: avg(batches.map((b) => b.attendance_pct)),
      label: "Attendance",
      sublabel: "All batches",
      large: false,
    },
    {
      value: avg(batches.map((b) => b.completion_pct)),
      label: "Completion",
      sublabel: "Academy avg",
      large: true,
    },
    {
      value: totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0,
      label: "Fee Paid",
      sublabel: "All accounts",
      large: false,
    },
  ];

  const ringSet =
    role === "student" ? studentRings : role === "instructor" ? instructorRings : adminRings;
  const hasRingData =
    role === "student"
      ? enrollments.length > 0
      : role === "instructor"
      ? myBatches.length > 0
      : batches.length > 0 || payments.length > 0;

  const handleLogout = async () => {
    await apiLogout();
    // Full reload intentionally clears every client-side store/session value.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  };

  const settingsHref = `/${role}/settings`;
  const settingsActive = pathname.startsWith(settingsHref);

  // Real profile subtitle: student → enrolled course + batch (or "Not
  // enrolled yet"); instructor → own batch count; admin → "Administrator".
  const primaryEnrollment = [...enrollments].sort(
    (a, b) => b.progress_pct - a.progress_pct
  )[0];
  const primaryCourse = primaryEnrollment
    ? courses.find((c) => c.id === primaryEnrollment.course_id)
    : undefined;
  const primaryBatch = primaryEnrollment
    ? batches.find((b) => b.id === primaryEnrollment.batch_id)
    : undefined;
  const myBatchCount =
    role === "instructor"
      ? batches.filter((b) => b.instructor_id === activeProfile.id).length
      : 0;

  const profileSubtitle =
    role === "student"
      ? primaryCourse
        ? `${primaryCourse.title}${primaryBatch ? ` · ${primaryBatch.name}` : ""}`
        : "Not enrolled yet"
      : role === "instructor"
      ? myBatchCount > 0
        ? `Instructor · ${myBatchCount} batch${myBatchCount === 1 ? "" : "es"}`
        : "Instructor"
      : "Administrator";

  // Next upcoming batch for the student promo card (real data only).
  const nextBatch = [...batches]
    .filter((b) => b.is_active)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];

  // Today's date, rendered fresh on every mount — never a hardcoded label.
  const resolvedDateLabel =
    dateLabel ??
    new Date().toLocaleDateString("en-PK", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const renderRightPanelContent = () => (
    <div className="space-y-6">
      <div className="flex flex-col items-center text-center pb-5 border-b border-line">
        <span
          className="w-16 h-16 rounded-pill text-white font-display text-[20px] font-bold inline-flex items-center justify-center mb-3"
          style={{ backgroundColor: activeProfile.avatar_color }}
        >
          {activeProfile.avatar_initials}
        </span>
        <h2 className="font-heading text-[18px] font-semibold text-ink">
          {activeProfile.full_name}
        </h2>
        <p className="text-[13px] text-muted mt-0.5">{profileSubtitle}</p>

        {/* 3 progress rings (middle one larger) */}
        {hasRingData ? (
          <div className="grid grid-cols-3 items-end gap-2 w-full mt-5">
            {ringSet.map((r) => (
              <ProgressRing
                key={r.label}
                value={r.value}
                size={r.large ? 86 : 72}
                strokeWidth={r.large ? 8 : 6}
                label={r.label}
                sublabel={r.sublabel}
              />
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-muted mt-5 text-center">
            No progress data yet.
          </p>
        )}
      </div>

      {rightWidget && (
        <motion.div
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {rightWidget}
        </motion.div>
      )}
    </div>
  );

  if (!sessionReady) {
    return (
      <div className="min-h-screen bg-canvas p-4 sm:p-6 flex flex-col gap-4">
        <div className="h-10 w-64 rounded-pill bg-surface animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-widget bg-surface animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-widget bg-surface animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas p-2 sm:p-3 lg:p-4 pb-24 md:pb-4 overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-pill focus:bg-electric focus:px-5 focus:py-2.5 focus:text-[14px] focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto max-w-[1440px] rounded-frame bg-canvas flex gap-4 items-start">
        {/* LEFT SIDEBAR: Desktop collapsible (248px / 76px) + Tablet rail (76px) */}
        <aside
          className={`hidden md:flex flex-col justify-between rounded-panel bg-surface p-3.5 sticky top-4 shrink-0 transition-all duration-200 min-h-[calc(100vh-2rem)] ${
            collapsed ? "w-[76px]" : "md:w-[76px] xl:w-[248px]"
          }`}
        >
          <div>
            {/* Brand + Collapse button */}
            <div className="flex items-center justify-between gap-2 px-1.5 pb-5">
              <div className="hidden xl:block">
                <BrandMark collapsed={collapsed} />
              </div>
              <div className="xl:hidden">
                <BrandMark collapsed={true} />
              </div>
              <button
                type="button"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                onClick={() => setCollapsed((c) => !c)}
                className="hidden xl:inline-flex w-8 h-8 rounded-pill bg-electric-50 text-electric items-center justify-center hover:bg-electric hover:text-white transition-colors shrink-0"
              >
                {collapsed ? (
                  <ChevronRight size={16} strokeWidth={1.75} />
                ) : (
                  <ChevronLeft size={16} strokeWidth={1.75} />
                )}
              </button>
            </div>

            {/* Navigation */}
            <nav aria-label={`${role} navigation`} className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={`relative flex items-center justify-between gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                      active ? "text-electric" : "text-muted hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={`active-nav-pill-${role}`}
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-pill bg-electric-50"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon
                        size={20}
                        strokeWidth={1.75}
                        className="shrink-0"
                      />
                      <span
                        className={`truncate ${
                          collapsed ? "hidden" : "hidden xl:inline"
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>

                    {item.badge !== undefined && !collapsed && (
                      <span className="relative z-10 hidden xl:inline-flex">
                        <Badge tone={item.badgeTone ?? "volt"}>
                          {item.badge}
                        </Badge>
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="my-4 h-px bg-line" />

            {/* Settings & Log out */}
            <div className="space-y-1">
              <Link
                href={settingsHref}
                title="Settings"
                className={`relative flex items-center gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                  settingsActive
                    ? "text-electric"
                    : "text-muted hover:text-ink hover:bg-canvas"
                }`}
              >
                {settingsActive && (
                  <motion.span
                    layoutId={`active-nav-pill-${role}`}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                    }}
                    className="absolute inset-0 rounded-pill bg-electric-50"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 min-w-0">
                  <Settings size={20} strokeWidth={1.75} className="shrink-0" />
                  <span
                    className={collapsed ? "hidden" : "hidden xl:inline"}
                  >
                    Settings
                  </span>
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                className="w-full flex items-center gap-3 rounded-pill px-3 py-2.5 text-[15px] font-semibold text-muted hover:text-rose hover:bg-rose-bg/50 transition-colors"
              >
                <LogOut size={20} strokeWidth={1.75} className="shrink-0" />
                <span
                  className={collapsed ? "hidden" : "hidden xl:inline"}
                >
                  Log out
                </span>
              </button>
            </div>
          </div>

          <div className="hidden xl:block">
            <PromoCard
              role={role}
              pendingDuesTotal={pendingDuesTotal}
              toGradeCount={toGradeCount}
              nextBatch={nextBatch}
              collapsed={collapsed}
            />
          </div>
        </aside>

        {/* MAIN CANVAS */}
        <main
          id="main-content"
          className="flex-1 min-w-0 px-1 sm:px-2 py-2"
        >
          {bootstrapError && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-widget border border-rose/30 bg-rose-bg px-4 py-3"
            >
              <p className="text-[14px] font-medium text-rose">
                {bootstrapError}
              </p>
              <button
                type="button"
                onClick={retryBootstrap}
                className="rounded-pill bg-electric px-4 py-1.5 text-[13px] font-semibold text-white hover:opacity-90"
              >
                Retry
              </button>
            </div>
          )}
          {/* PageHeader */}
          <header className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="font-heading font-semibold text-[clamp(1.75rem,2.5vw+0.8rem,2.75rem)] leading-[1.1] text-ink">
                {title}
              </h1>
              <p className="text-[14px] font-medium text-muted mt-1.5">
                {resolvedDateLabel}
              </p>
            </div>

            <div className="flex items-center gap-2.5 relative">
              <IconButton
                label="Search current page"
                active={searchOpen || Boolean(searchQuery)}
                onClick={() => setSearchOpen((o) => !o)}
              >
                <Search size={20} strokeWidth={1.75} />
              </IconButton>

              <div className="relative">
                <IconButton
                  label="Notifications"
                  active={bellOpen}
                  hasDot={unreadBellCount > 0}
                  aria-expanded={bellOpen}
                  onClick={() => setBellOpen((o) => !o)}
                >
                  <Bell size={20} strokeWidth={1.75} />
                </IconButton>

                <Popover
                  open={bellOpen}
                  onClose={() => setBellOpen(false)}
                  className="w-80 sm:w-96"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                    <span className="font-heading text-[16px] font-semibold text-ink">
                      Notifications
                    </span>
                    <button
                      type="button"
                      onClick={() => markAllNotificationsRead()}
                      className="text-[13px] font-semibold text-electric hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-line max-h-72 overflow-y-auto mt-1">
                    {roleNotifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setBellOpen(false)}
                        className="flex items-start gap-2.5 py-3 hover:bg-canvas px-1.5 rounded-row"
                      >
                        <span
                          className={`w-2 h-2 rounded-pill mt-2 shrink-0 ${
                            n.unread ? "bg-volt ring-2 ring-ink/20" : "bg-line"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-ink leading-snug">
                            {n.title}
                          </p>
                          <p className="text-[12px] text-muted mt-0.5">
                            {n.time}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </Popover>
              </div>

              {/* <1280px Right Panel Avatar Slide-Over Trigger */}
              <button
                type="button"
                aria-label="Open profile and activity panel"
                aria-expanded={rightDrawerOpen}
                onClick={() => setRightDrawerOpen(true)}
                className="xl:hidden w-11 h-11 rounded-pill text-white text-[14px] font-bold inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: activeProfile.avatar_color }}
              >
                {activeProfile.avatar_initials}
              </button>
            </div>
          </header>

          {/* Search Filter Bar when toggled */}
          {searchOpen && (
            <div className="mb-5 rounded-widget bg-surface p-3 flex items-center gap-3 shadow-subtle">
              <Search size={18} strokeWidth={1.75} className="text-muted ml-2 shrink-0" />
              <label htmlFor="workspace-search" className="sr-only">
                Filter lists on this page
              </label>
              <input
                id="workspace-search"
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter courses, students, lessons, or assignments..."
                className="flex-1 h-9 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-[13px] font-semibold text-electric px-2"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                }}
                className="w-8 h-8 rounded-pill bg-canvas text-ink inline-flex items-center justify-center"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
          )}

          {/* Motion 1: Page Enter (fade + rise 12px) */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="space-y-5"
          >
            {children}
          </motion.div>
        </main>

        {/* RIGHT PANEL: Sticky on >=1280px */}
        <aside className="hidden xl:block w-[300px] shrink-0 rounded-panel bg-surface p-5 sticky top-4">
          {renderRightPanelContent()}
        </aside>
      </div>

      {/* Tablet / Mobile Right Panel Slide-Over Drawer */}
      <Drawer
        open={rightDrawerOpen}
        onClose={() => setRightDrawerOpen(false)}
        title="Profile & Activity"
        subtitle={profileSubtitle}
      >
        {renderRightPanelContent()}
      </Drawer>

      {/* Mobile Bottom Tab Bar (<768px): 4 primary items + More drawer */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line px-2 py-2 flex items-center justify-around"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-row text-[11px] font-semibold ${
                active ? "text-electric" : "text-muted"
              }`}
            >
              <Icon size={20} strokeWidth={1.75} />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={mobileMoreOpen}
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-row text-[11px] font-semibold text-muted"
        >
          <MoreHorizontal size={20} strokeWidth={1.75} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      <Drawer
        open={mobileMoreOpen}
        onClose={() => setMobileMoreOpen(false)}
        title="More"
        subtitle={activeProfile.full_name}
      >
        <div className="space-y-2">
          {navItems.slice(4).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMoreOpen(false)}
                className="flex items-center justify-between rounded-row bg-canvas px-4 py-3 font-semibold text-ink"
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} strokeWidth={1.75} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <Badge tone={item.badgeTone ?? "volt"}>{item.badge}</Badge>
                )}
              </Link>
            );
          })}
          <Link
            href={settingsHref}
            onClick={() => setMobileMoreOpen(false)}
            className={`flex items-center gap-3 rounded-row px-4 py-3 font-semibold ${
              settingsActive
                ? "bg-electric-50 text-electric"
                : "bg-canvas text-ink"
            }`}
          >
            <Settings size={18} strokeWidth={1.75} />
            Settings
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 rounded-row bg-rose-bg px-4 py-3 font-semibold text-rose"
          >
            <LogOut size={18} strokeWidth={1.75} />
            Log out
          </button>
        </div>
      </Drawer>
    </div>
  );
}
