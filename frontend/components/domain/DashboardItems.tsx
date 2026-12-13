"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Play, X } from "lucide-react";
import { ProgressBar } from "@/components/data/Progress";
import { StatusPill } from "@/components/ui/Badges";

export function CourseRow({
  title,
  lessonsCompleted,
  lessonsTotal,
  progressPct,
  href,
  selected = false,
}: {
  title: string;
  lessonsCompleted: number;
  lessonsTotal: number;
  progressPct: number;
  href: string;
  selected?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex items-center justify-between gap-4 rounded-row px-4 py-3.5 transition-colors ${
        selected
          ? "bg-electric-50"
          : "bg-surface hover:bg-electric-50"
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="font-semibold text-[15px] text-ink truncate">
            {title}
          </span>
          <span className="text-[13px] font-medium text-muted shrink-0">
            {lessonsCompleted}/{lessonsTotal} lessons
          </span>
        </div>
        <ProgressBar value={progressPct} />
      </div>
      <span className="w-9 h-9 rounded-pill bg-canvas group-hover:bg-electric group-hover:text-white text-ink inline-flex items-center justify-center shrink-0 transition-colors">
        <ArrowRight size={17} strokeWidth={1.75} />
      </span>
    </Link>
  );
}

export function LessonRow({
  lessonNumber,
  title,
  duration,
  status,
  metaLabel,
  href,
}: {
  lessonNumber: number;
  title: string;
  duration: string;
  status: "completed" | "in_progress" | "upcoming";
  metaLabel: string;
  href: string;
}) {
  const rowBg =
    status === "completed"
      ? "bg-mint-bg"
      : status === "in_progress"
      ? "bg-electric-50"
      : "bg-surface border border-line";

  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-row px-4 py-3.5 ${rowBg}`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <span
          className={`w-9 h-9 rounded-pill text-[14px] font-bold inline-flex items-center justify-center shrink-0 ${
            status === "completed"
              ? "bg-mint text-white"
              : status === "in_progress"
              ? "bg-electric text-white"
              : "bg-canvas text-ink"
          }`}
        >
          {status === "completed" ? (
            <Check size={17} strokeWidth={2.2} />
          ) : (
            lessonNumber
          )}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-[15px] text-ink truncate">{title}</p>
          <p className="text-[13px] text-muted">{duration}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {status === "completed" ? (
          <StatusPill tone="mint">Complete</StatusPill>
        ) : status === "in_progress" ? (
          <StatusPill tone="electric">{metaLabel}</StatusPill>
        ) : (
          <span className="text-[13px] font-medium text-muted hidden sm:inline">
            {metaLabel}
          </span>
        )}
        <Link
          href={href}
          aria-label={`Play lesson ${lessonNumber}: ${title}`}
          className="w-10 h-10 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-ink hover:text-white transition-colors active:scale-[0.97]"
        >
          <Play size={16} strokeWidth={1.75} fill="currentColor" />
        </Link>
      </div>
    </div>
  );
}

export type TimelineBlock = {
  id: string;
  hour: string;
  title: string;
  timeRange: string;
  tone: "butter" | "electric" | "mint";
};

const EVENT_TONE: Record<string, TimelineBlock["tone"]> = {
  live: "electric",
  lab: "mint",
  deadline: "butter",
  review: "electric",
};

const fmtHour = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:00`;

// Maps real schedule events into the HourTimeline block shape used by the
// role dashboards. Sorted by start time, capped at 3 blocks.
export function scheduleToTimelineBlocks(
  events: import("@/lib/types").ScheduleEvent[]
): TimelineBlock[] {
  return [...events]
    .sort((a, b) => a.start_hour - b.start_hour)
    .slice(0, 3)
    .map((e) => ({
      id: e.id,
      hour: fmtHour(e.start_hour),
      title: e.title,
      timeRange: `${fmtHour(e.start_hour)} – ${fmtHour(e.start_hour + e.duration_hours)} · ${e.room_label || e.kind}`,
      tone: EVENT_TONE[e.kind] ?? "electric",
    }));
}

export function HourTimeline({
  title,
  blocks,
}: {
  title: string;
  blocks: TimelineBlock[];
}) {
  // Original 11:00–17:00 grid, extended only when a real event falls outside
  // it — keeps the widget compact while never dropping scheduled items.
  const baseHours = ["11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
  const extraHours = blocks
    .map((b) => b.hour)
    .filter((h) => !baseHours.includes(h));
  const hours = [...baseHours, ...extraHours].sort();

  return (
    <div>
      <h3 className="font-heading text-[16px] font-semibold text-ink mb-3">
        {title}
      </h3>
      <div className="space-y-2.5">
        {hours.map((h) => {
          const item = blocks.find((b) => b.hour === h);
          if (!item) {
            return (
              <div key={h} className="flex items-center gap-3">
                <span className="w-11 text-[12px] font-medium text-muted shrink-0">
                  {h}
                </span>
                <div className="flex-1 h-px bg-line" />
              </div>
            );
          }

          const cardCls =
            item.tone === "butter"
              ? "bg-butter-bg border-l-4 border-butter"
              : item.tone === "mint"
              ? "bg-mint-bg border-l-4 border-mint"
              : "bg-electric-50 border-l-4 border-electric";

          return (
            <div key={h} className="flex items-start gap-3">
              <span className="w-11 text-[12px] font-semibold text-ink pt-2 shrink-0">
                {h}
              </span>
              <div className={`flex-1 rounded-row px-3 py-2.5 ${cardCls}`}>
                <p className="text-[14px] font-semibold text-ink leading-snug">
                  {item.title}
                </p>
                <p className="text-[12px] text-text mt-0.5">{item.timeRange}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AnnouncementCard({
  tag = "LIVE CLASS",
  title,
  ctaHref,
  ctaLabel = "Join link",
  onDismiss,
}: {
  tag?: string;
  title: string;
  ctaHref: string;
  ctaLabel?: string;
  onDismiss: () => void;
}) {
  return (
    <div
      data-surface="electric"
      className="relative rounded-widget bg-electric text-white p-6 flex flex-col justify-between min-h-[300px] overflow-visible"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="rounded-pill bg-volt text-ink px-3 py-1 text-[12px] font-bold tracking-[0.04em]">
            {tag}
          </span>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={onDismiss}
            className="w-8 h-8 rounded-pill bg-white/15 text-white inline-flex items-center justify-center hover:bg-white/25"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <h3 className="font-display text-[20px] font-semibold leading-snug text-white mb-5">
          {title}
        </h3>

        <Link
          href={ctaHref}
          className="inline-flex items-center justify-center rounded-pill bg-surface text-ink px-4 py-2 text-[14px] font-semibold hover:bg-volt transition-colors active:scale-[0.97]"
        >
          {ctaLabel}
        </Link>
      </div>

      {/* Live Q&A workshop photo */}
      <div className="relative h-28 w-full rounded-[14px] overflow-hidden border border-white/25 mt-4">
        <Image
          src="/images/mentor-qa.jpg"
          alt="Live instructor Q&A and workshop session"
          fill
          sizes="(max-width: 1024px) 100vw, 320px"
          className="object-cover"
        />
      </div>
    </div>
  );
}
