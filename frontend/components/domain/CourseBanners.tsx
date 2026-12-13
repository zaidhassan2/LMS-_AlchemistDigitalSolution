"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Play } from "lucide-react";
import { Course, CourseIllustration } from "@/lib/types";
import {
  ArrowCircle as ActionArrowCircle,
} from "@/components/ui/Button";
import { formatPKR } from "@/lib/utils";

const COURSE_PHOTO_MAP: Record<CourseIllustration, string> = {
  "code-blocks": "/images/courses/frontend.jpg",
  laptop: "/images/courses/fullstack.jpg",
  "pen-tool": "/images/courses/uiux.jpg",
  "chart-cube": "/images/courses/data.jpg",
  shield: "/images/courses/security.jpg",
};

export function getCoursePhoto(course: Course): string {
  return course.thumbnail_url || COURSE_PHOTO_MAP[course.illustration];
}

export type BannerTheme = "white" | "ink" | "electric" | "lilac" | "volt";

const bannerThemeMap: Record<
  BannerTheme,
  {
    bg: string;
    title: string;
    body: string;
    statBorder: string;
    statLabel: string;
    tagBg: string;
    arrowTone: "volt" | "ink";
    supportPill: string;
  }
> = {
  white: {
    bg: "bg-surface border border-line",
    title: "text-ink",
    body: "text-text",
    statBorder: "border-line bg-canvas/50",
    statLabel: "text-muted",
    tagBg: "bg-electric-50 text-electric",
    arrowTone: "volt",
    supportPill: "bg-mint-bg text-mint",
  },
  ink: {
    bg: "bg-ink",
    title: "text-white",
    body: "text-white/85",
    statBorder: "border-white/25 bg-graphite",
    statLabel: "text-white/80",
    tagBg: "bg-volt text-ink",
    arrowTone: "volt",
    supportPill: "bg-white/15 text-white",
  },
  electric: {
    bg: "bg-electric",
    title: "text-white",
    body: "text-white/90",
    statBorder: "border-white/30 bg-white/10",
    statLabel: "text-white/85",
    tagBg: "bg-volt text-ink",
    arrowTone: "volt",
    supportPill: "bg-white text-electric",
  },
  lilac: {
    bg: "bg-lilac-bg",
    title: "text-ink",
    body: "text-text",
    statBorder: "border-ink/15 bg-surface/75",
    statLabel: "text-muted",
    tagBg: "bg-ink text-white",
    arrowTone: "volt",
    supportPill: "bg-surface text-ink",
  },
  volt: {
    bg: "bg-volt",
    title: "text-ink",
    body: "text-ink/85",
    statBorder: "border-ink/20 bg-butter-bg/75",
    statLabel: "text-ink/80",
    tagBg: "bg-ink text-white",
    arrowTone: "ink",
    supportPill: "bg-surface text-ink",
  },
};

export function CourseBanner({
  course,
  theme,
  onOpenDetail,
}: {
  course: Course;
  theme: BannerTheme;
  onOpenDetail: (course: Course) => void;
}) {
  const t = bannerThemeMap[theme];

  return (
    <article
      className={`group relative overflow-visible rounded-panel p-6 sm:p-8 transition-colors ${t.bg}`}
      data-surface={
        theme === "electric" ? "electric" : theme === "ink" ? "dark" : undefined
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Columns 1–7: Text + Stats + Career support aligned to stat boxes bottom */}
        <div className="md:col-span-7 order-2 md:order-1">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h3
              className={`font-display font-semibold text-[clamp(1.35rem,2vw,1.75rem)] leading-tight ${t.title}`}
            >
              {course.title}
            </h3>
            <span
              className={`rounded-pill px-3.5 py-1 text-[14px] font-semibold ${t.tagBg}`}
            >
              {course.tag}
            </span>
          </div>

          <p className={`text-[16px] leading-relaxed mb-5 ${t.body}`}>
            {course.description}
          </p>

          {/* Stat boxes + bottom-aligned Career support & Arrow */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 flex-1">
              <div
                className={`rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Duration
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.duration_label}
                </div>
              </div>
              <div
                className={`rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Curriculum
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.modules_count} modules
                </div>
              </div>
              <div
                className={`col-span-2 sm:col-span-1 rounded-row border px-3.5 py-2.5 ${t.statBorder}`}
              >
                <div
                  className={`text-[13px] uppercase tracking-[0.06em] font-semibold ${t.statLabel}`}
                >
                  Portfolio
                </div>
                <div
                  className={`font-display text-[16px] font-semibold mt-0.5 ${t.title}`}
                >
                  {course.projects_count} projects
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-start sm:self-end">
              <span
                className={`rounded-pill px-4 py-2 text-[14px] font-semibold ${t.supportPill}`}
              >
                Career support
              </span>
              <button
                type="button"
                aria-label={`Inspect ${course.title} curriculum`}
                onClick={() => onOpenDetail(course)}
                className="inline-flex items-center focus-visible:rounded-pill"
              >
                <ActionArrowCircle
                  tone={t.arrowTone}
                  size="lg"
                  rotateOnGroupHover
                />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className={`text-[16px] font-semibold ${t.title}`}>
              {formatPKR(course.fee_pkr)} · {course.instalments_count} instalments
            </span>
            <span className={`text-[14px] font-medium ${t.statLabel}`}>
              Next batch {course.next_batch_date} · {course.seats_left} seats left
            </span>
          </div>
        </div>

        {/* Columns 8–12: Contextual Course Photo */}
        <div className="md:col-span-5 order-1 md:order-2 flex justify-center md:justify-end items-center">
          <div className="relative w-full h-[190px] sm:h-[220px] md:h-[250px] rounded-[20px] overflow-hidden border-2 border-white/20 transition-transform duration-200 ease-out group-hover:-translate-y-1.5">
            <Image
              src={getCoursePhoto(course)}
              alt={`${course.title} studio workspace`}
              fill
              sizes="(max-width: 768px) 100vw, 480px"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export function MiniCourseBanner({
  course,
  tint,
  href,
}: {
  course: Course;
  tint: "lilac" | "ink" | "volt";
  href: string;
}) {
  const cls =
    tint === "ink"
      ? "bg-ink text-white"
      : tint === "volt"
      ? "bg-volt text-ink"
      : "bg-lilac-bg text-ink";

  return (
    <Link
      href={href}
      className={`group relative min-w-0 flex items-center justify-between gap-3 rounded-panel p-5 overflow-visible transition-colors ${cls}`}
    >
      <div className="min-w-0">
        <span
          className={`inline-block rounded-pill px-2.5 py-0.5 text-[12px] font-semibold mb-2 ${
            tint === "ink"
              ? "bg-volt text-ink"
              : tint === "volt"
              ? "bg-ink text-white"
              : "bg-surface text-ink"
          }`}
        >
          {course.category}
        </span>
        <h3 className="font-display text-[17px] font-semibold leading-snug truncate">
          {course.title}
        </h3>
        <p
          className={`text-[14px] mt-1 ${
            tint === "ink" ? "text-white/75" : "text-ink/75"
          }`}
        >
          {course.modules_count} modules · {course.duration_label}
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:block relative w-20 h-16 rounded-[12px] overflow-hidden border border-black/10 transition-transform duration-200 group-hover:-translate-y-1">
          <Image
            src={getCoursePhoto(course)}
            alt={course.title}
            fill
            sizes="80px"
            className="object-cover"
          />
        </div>
        <ActionArrowCircle
          tone={tint === "volt" ? "ink" : "volt"}
          size="md"
          rotateOnGroupHover
        />
      </div>
    </Link>
  );
}

export function ClassHeroBanner({
  title,
  lessonsLabel,
  nextLabel,
  playHref,
  avatars = [],
  peerCount = 0,
}: {
  title: string;
  lessonsLabel: string;
  nextLabel: string;
  playHref: string;
  avatars?: string[];
  peerCount?: number;
}) {
  return (
    <section
      data-surface="electric"
      className="relative rounded-panel bg-electric text-white p-6 sm:p-8 pb-10 mb-6 overflow-visible"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-pill bg-volt text-ink px-3.5 py-1 text-[13px] font-bold mb-4">
            <span>{nextLabel}</span>
          </div>
          <h2 className="font-display text-[clamp(1.35rem,2.4vw,2rem)] font-semibold leading-tight text-white">
            {title}
          </h2>
          <p className="text-[16px] text-white/85 mt-2">{lessonsLabel}</p>

          {(avatars.length > 0 || peerCount > 0) && (
            <div className="flex items-center gap-3 mt-5">
              {avatars.length > 0 && (
                <div className="flex -space-x-2">
                  {avatars.slice(0, 4).map((ini, i) => (
                    <span
                      key={ini}
                      className="w-8 h-8 rounded-pill border-2 border-electric bg-surface text-ink text-[11px] font-bold inline-flex items-center justify-center"
                      style={{ zIndex: 4 - i }}
                    >
                      {ini}
                    </span>
                  ))}
                </div>
              )}
              {peerCount > 0 && (
                <span className="text-[14px] font-medium text-white/90">
                  +{peerCount} classmates
                </span>
              )}
            </div>
          )}
        </div>

        <div className="relative w-full md:w-[300px] h-[175px] rounded-[18px] overflow-hidden border-2 border-white/25 shrink-0">
          <Image
            src="/images/batch-coding.jpg"
            alt="Batch 04 learners coding together in workshop"
            fill
            sizes="(max-width: 768px) 100vw, 300px"
            className="object-cover"
          />
        </div>
      </div>

      {/* Round --ink play button notched into bottom edge */}
      <Link
        href={playHref}
        aria-label="Resume next lesson in player"
        className="absolute -bottom-6 left-8 w-14 h-14 rounded-pill bg-ink text-white border-4 border-canvas inline-flex items-center justify-center hover:bg-volt hover:text-ink transition-colors active:scale-[0.97]"
      >
        <Play size={22} strokeWidth={1.75} fill="currentColor" />
      </Link>
    </section>
  );
}
