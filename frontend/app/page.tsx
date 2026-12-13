"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, X } from "lucide-react";
import * as analyticsApi from "@/lib/api/analytics";
import { Course, CourseCategory } from "@/lib/types";
import { LandingFrame, LandingNav } from "@/components/layout/LandingChrome";
import { ArrowCircle, Button } from "@/components/ui/Button";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { SegmentedControl, Tabs } from "@/components/ui/Tabs";
import { Drawer } from "@/components/ui/Overlays";
import { Input, Select } from "@/components/ui/FormControls";
import { ProgressRing } from "@/components/data/Progress";
import { BannerTheme, CourseBanner } from "@/components/domain/CourseBanners";
import { VerifyForm } from "@/components/domain/CertificateAndReceipt";
import { formatPKR } from "@/lib/utils";

const TOPIC_CHIPS = [
  "HTML & CSS",
  "JavaScript",
  "React",
  "Node.js",
  "Python",
  "SQL",
  "Figma",
  "Git",
  "Linux",
  "Networking",
];

const BANNER_THEMES: BannerTheme[] = [
  "white",
  "ink",
  "electric",
  "lilac",
  "volt",
];

const BATCH_STEPS = [
  {
    num: "01",
    week: "Week 0",
    title: "Register at the front desk",
    note: "Choose a morning, evening, or weekend cohort in Lahore or online.",
    bg: "bg-butter-bg text-ink",
  },
  {
    num: "02",
    week: "Week 1",
    title: "Join your batch",
    note: "Join your 25-person cohort channel and weekly live schedule.",
    bg: "bg-electric-50 text-ink",
  },
  {
    num: "03",
    week: "Weeks 2–20",
    title: "Watch recorded lessons",
    note: "Rewatch HD lectures, download lab starters, practice weekly sprints, and track module completion.",
    bg: "bg-mint-bg text-ink",
  },
  {
    num: "04",
    week: "Ongoing",
    title: "Submit & get graded",
    note: "Push GitHub repos and get line-by-line mentor feedback.",
    bg: "bg-lilac-bg text-ink",
  },
  {
    num: "05",
    week: "Final week",
    title: "Receive your certificate",
    note: "Unlock your verified credential with a public lookup ID.",
    bg: "bg-volt text-ink",
  },
];

type Catalog = Awaited<ReturnType<typeof analyticsApi.getPublicCatalog>>;

type TrackTile = { title: string; description: string; courseId: string };
type LearningTrack = { id: string; label: string; tiles: TrackTile[] };

const TRACK_ORDER: { id: CourseCategory; label: string }[] = [
  { id: "Development", label: "Development" },
  { id: "Design", label: "Design" },
  { id: "Data", label: "Data" },
  { id: "Security", label: "Security" },
];

export default function LandingPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [catalogNonce, setCatalogNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setCatalogError(false);
    analyticsApi
      .getPublicCatalog()
      .then((c) => {
        if (!cancelled) setCatalog(c);
      })
      .catch(() => {
        if (!cancelled) setCatalogError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [catalogNonce]);

  const COURSES = catalog?.courses ?? [];
  const MODULES = catalog?.modules ?? [];
  const LESSONS = catalog?.lessons ?? [];
  const INSTRUCTORS = catalog?.instructors ?? [];
  const nextBatchDate = useMemo(() => {
    const dates = COURSES.map((c) => c.next_batch_date).filter(Boolean);
    return dates.length ? dates.sort()[0] : "";
  }, [COURSES]);

  // Learning tracks are derived from the real published catalog — one track
  // per course category, tiles are the actual courses in that category.
  const LEARNING_TRACKS: LearningTrack[] = useMemo(
    () =>
      TRACK_ORDER.map((t) => ({
        id: t.id,
        label: t.label,
        tiles: COURSES.filter((c) => c.category === t.id).map((c) => ({
          title: c.title,
          description: `${c.duration_label} · ${c.modules_count} modules · next batch ${c.next_batch_date}`,
          courseId: c.id,
        })),
      })).filter((t) => t.tiles.length > 0),
    [COURSES]
  );

  const [categoryFilter, setCategoryFilter] = useState<"All" | CourseCategory>(
    "All"
  );
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [activeTrackId, setActiveTrackId] = useState("");

  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCourse, setLeadCourse] = useState("");
  const [leadError, setLeadError] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  useEffect(() => {
    if (catalog && !leadCourse) setLeadCourse(catalog.courses[0]?.id ?? "");
    if (catalog && !activeTrackId && LEARNING_TRACKS.length) {
      setActiveTrackId(LEARNING_TRACKS[0].id);
    }
  }, [catalog, leadCourse, activeTrackId, LEARNING_TRACKS]);

  const filteredCourses = COURSES.filter((c) => {
    if (categoryFilter !== "All" && c.category !== categoryFilter) {
      return false;
    }
    if (topicFilter && !c.topics.includes(topicFilter)) {
      return false;
    }
    return true;
  });

  const handleTopicClick = (topic: string) => {
    setCategoryFilter("All");
    setTopicFilter((prev) => (prev === topic ? null : topic));
    const el = document.getElementById("courses");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const activeTrack =
    LEARNING_TRACKS.find((t) => t.id === activeTrackId) ??
    LEARNING_TRACKS[0];

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim()) {
      setLeadError("Please enter your full name and phone number.");
      return;
    }
    if (leadPhone.replace(/\D/g, "").length < 10) {
      setLeadError("Enter a valid Pakistani mobile number (e.g. 0300 4189201).");
      return;
    }
    setLeadError("");
    setLeadSubmitted(true);
  };

  const drawerModules = selectedCourse
    ? MODULES.filter((m) => m.course_id === selectedCourse.id)
    : [];
  const drawerLessons = selectedCourse
    ? LESSONS.filter((l) => l.course_id === selectedCourse.id)
    : [];
  const drawerInstructor = selectedCourse
    ? INSTRUCTORS.find((p) => p.id === selectedCourse.instructor_id)
    : null;

  if (!catalog) {
    return (
      <LandingFrame>
        <LandingNav />
        {catalogError ? (
          <div className="rounded-panel bg-graphite p-10 sm:p-14 text-center space-y-4">
            <h1 className="font-display text-[22px] font-bold text-white">
              Could not load the course catalog
            </h1>
            <p className="text-[15px] text-white/70">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => setCatalogNonce((n) => n + 1)}
              className="inline-flex items-center justify-center rounded-pill bg-volt text-ink px-6 py-2.5 text-[14px] font-bold hover:opacity-95"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="rounded-panel bg-graphite p-10 sm:p-14 space-y-4">
            <div className="h-10 w-2/3 rounded-pill bg-white/10 animate-pulse" />
            <div className="h-6 w-1/2 rounded-pill bg-white/10 animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-40 rounded-panel bg-white/10 animate-pulse"
                />
              ))}
            </div>
          </div>
        )}
      </LandingFrame>
    );
  }

  return (
    <LandingFrame>
      {/* 1. NAV */}
      <LandingNav />

      {/* 2. HERO — --graphite rounded block, 7/5 split, left-aligned */}
      <section
        data-surface="dark"
        className="rounded-panel bg-graphite text-white p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center rounded-pill bg-volt text-ink px-4 py-1.5 text-[14px] font-bold tracking-[0.04em]">
              {nextBatchDate
                ? `ENROLMENT OPEN · NEXT BATCH STARTS ${nextBatchDate.toUpperCase()}`
                : "ENROLMENT OPEN"}
            </span>

            <h1 className="font-display font-bold text-[clamp(2.25rem,4.6vw+0.75rem,4.75rem)] leading-[1.02] tracking-[-0.02em] text-white">
              Learn to code with a batch, a mentor and a deadline.
            </h1>

            <p className="text-[18px] leading-[1.6] text-white/80 max-w-[60ch]">
              Recorded lessons you can rewatch, assignments your instructor
              actually grades, fee instalments you can track, and a certificate
              anyone can verify.
            </p>

            {/* ONE primary pill + underlined text link */}
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <a
                href="#courses"
                className="group inline-flex items-center gap-3 rounded-pill bg-volt text-ink pl-6 pr-2 py-2 font-semibold text-[16px] active:scale-[0.97] transition-transform"
              >
                <span>See the courses</span>
                <ArrowCircle tone="ink" size="md" rotateOnGroupHover />
              </a>

              <Link
                href="/login"
                className="text-[16px] font-semibold text-white underline underline-offset-4 hover:text-volt transition-colors"
              >
                Already enrolled? Sign in →
              </Link>
            </div>

            {/* Outlined topic chips */}
            <div className="flex flex-wrap gap-2 pt-2">
              {TOPIC_CHIPS.map((topic) => (
                <Chip
                  key={topic}
                  darkSurface
                  active={topicFilter === topic}
                  onClick={() => handleTopicClick(topic)}
                >
                  {topic}
                </Chip>
              ))}
            </div>
          </div>

          {/* Right 5 cols: Enlarged Student Dashboard Preview (min-h 420px, -3deg tilt, 180px laptop bottom-left) */}
          <div className="lg:col-span-5 relative pb-12 sm:pb-10 lg:pb-8">
            <div className="relative rounded-panel bg-surface text-ink p-5 sm:p-6 min-h-[420px] flex flex-col justify-between gap-4 lg:-rotate-3">
              {/* Top row: Receipt chip + Profile */}
              <div>
                <div className="inline-flex items-center gap-2 rounded-pill bg-surface border border-line px-3.5 py-1.5 text-[14px] font-bold text-ink shadow-subtle mb-4">
                  <span className="w-2.5 h-2.5 rounded-pill bg-mint shrink-0" />
                  <span>Fees &amp; receipts in one place</span>
                </div>

                <div className="flex items-center gap-3 pb-4 border-b border-line">
                  <span className="w-11 h-11 rounded-pill bg-electric text-white text-[14px] font-bold inline-flex items-center justify-center shrink-0">
                    FL
                  </span>
                  <div>
                    <p className="font-heading text-[16px] font-semibold text-ink">
                      Student dashboard
                    </p>
                    <p className="text-[14px] text-muted">
                      Progress across your enrolled courses
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 items-end py-4">
                  <ProgressRing
                    value={68}
                    size={58}
                    strokeWidth={5}
                    label="UI/UX"
                  />
                  <ProgressRing
                    value={80}
                    size={76}
                    strokeWidth={7}
                    label="Web Dev"
                  />
                  <ProgressRing
                    value={54}
                    size={58}
                    strokeWidth={5}
                    label="Data"
                  />
                </div>
              </div>

              {/* Continue lessons preview */}
              <div className="space-y-2 pt-3 border-t border-line">
                <p className="font-heading text-[15px] font-semibold text-ink">
                  Continue lessons
                </p>
                <div className="flex items-center justify-between gap-2 rounded-row bg-mint-bg px-3.5 py-2 text-[14px]">
                  <span className="font-semibold text-ink truncate">
                    24. Custom Hooks
                  </span>
                  <StatusPill tone="mint">Complete</StatusPill>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-row bg-electric-50 px-3.5 py-2 text-[14px]">
                  <span className="font-semibold text-ink truncate">
                    25. Express Routing
                  </span>
                  <StatusPill tone="electric">Due 3d</StatusPill>
                </div>
              </div>

              {/* Today's activity widget with 2 colored blocks */}
              <div className="space-y-2 pt-3 border-t border-line">
                <p className="font-heading text-[15px] font-semibold text-ink">
                  Today&apos;s activity
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-row bg-electric-50 border-l-4 border-electric px-3 py-2">
                    <p className="text-[14px] font-semibold text-ink leading-tight">
                      14:00 · API Due
                    </p>
                  </div>
                  <div className="rounded-row bg-butter-bg border-l-4 border-butter px-3 py-2">
                    <p className="text-[14px] font-semibold text-ink leading-tight">
                      16:00 · Hooks Q&amp;A
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Studio cohort photo badge overlapping bottom-left corner */}
            <div className="absolute -bottom-6 -left-2 sm:-bottom-8 sm:-left-6 z-20 pointer-events-none">
              <div className="relative w-[176px] h-[116px] sm:w-[208px] sm:h-[136px] rounded-[18px] overflow-hidden border-4 border-graphite bg-ink">
                <Image
                  src="/images/campus-studio.jpg"
                  alt="Forgeline cohort students coding together"
                  fill
                  priority
                  sizes="208px"
                  className="object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-pill bg-volt px-2.5 py-0.5 text-[14px] font-bold text-ink">
                  Lahore · Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. "01 — Courses" — --surface block */}
      <section
        id="courses"
        className="rounded-panel bg-surface p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px] space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric mb-2">
                01 — Courses
              </p>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                Structured tracks for every cohort
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <SegmentedControl
                value={categoryFilter}
                onChange={(val) => {
                  setCategoryFilter(val);
                  setTopicFilter(null);
                }}
                options={[
                  { value: "All", label: "All" },
                  { value: "Development", label: "Development" },
                  { value: "Design", label: "Design" },
                  { value: "Data", label: "Data" },
                  { value: "Security", label: "Security" },
                ]}
              />
            </div>
          </div>

          {topicFilter && (
            <div className="flex items-center gap-3">
              <span className="text-[15px] text-muted">
                Filtered by topic:{" "}
                <strong className="text-ink">{topicFilter}</strong>
              </span>
              <button
                type="button"
                onClick={() => setTopicFilter(null)}
                className="inline-flex items-center gap-1 rounded-pill bg-canvas px-3.5 py-1.5 text-[14px] font-semibold text-ink hover:bg-electric-50"
              >
                <X size={15} strokeWidth={1.75} />
                Clear topic
              </button>
            </div>
          )}

          {/* Full-width stacked course banners */}
          <div className="space-y-6">
            {filteredCourses.map((course, idx) => (
              <CourseBanner
                key={course.id}
                course={course}
                theme={BANNER_THEMES[idx % BANNER_THEMES.length]}
                onOpenDetail={(c) => setSelectedCourse(c)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. "02 — Learning tracks" — --canvas block */}
      {LEARNING_TRACKS.length > 0 && (
      <section className="rounded-panel bg-canvas p-6 sm:p-10 lg:p-12">
        <div className="mx-auto max-w-[1280px] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric mb-2">
                02 — Learning tracks
              </p>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                What you build inside each track
              </h2>
            </div>

            <Tabs
              value={activeTrack.id}
              onChange={setActiveTrackId}
              items={LEARNING_TRACKS.map((t) => ({ id: t.id, label: t.label }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeTrack.tiles.map((tile) => {
              const matchedCourse = COURSES.find((c) => c.id === tile.courseId);
              return (
                <button
                  key={tile.title}
                  type="button"
                  onClick={() =>
                    matchedCourse && setSelectedCourse(matchedCourse)
                  }
                  className="group text-left rounded-panel bg-surface p-6 flex flex-col justify-between gap-4 hover:bg-electric-50/60 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-display text-[20px] font-semibold text-ink">
                      {tile.title}
                    </h3>
                    <ArrowCircle tone="volt" size="md" rotateOnGroupHover />
                  </div>
                  <p className="text-[16px] text-text leading-relaxed max-w-[52ch]">
                    {tile.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* 5. "03 — How a batch runs" — full --ink block with real weighted time track */}
      <section
        id="how-it-works"
        data-surface="dark"
        className="rounded-panel bg-ink text-white p-6 sm:p-10 lg:p-12"
      >
        <div className="mx-auto max-w-[1280px] space-y-8">
          <div>
            <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-volt mb-2">
              03 — How a batch runs
            </p>
            <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-white">
              Five steps from admission to verified certificate
            </h2>
          </div>

          {/* Real Time Track: Desktop 2px horizontal line + week markers + variable-width blocks (step 3 widest); Mobile 2px vertical line */}
          <div className="relative">
            {/* Desktop continuous 2px horizontal track line */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-[34px] inset-x-0 h-[2px] bg-white/30"
            />
            {/* Mobile continuous 2px vertical track line */}
            <div
              aria-hidden="true"
              className="md:hidden absolute top-3 bottom-3 left-[7px] w-[2px] bg-white/30"
            />

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.75fr_1.1fr_1.1fr] gap-4 relative">
              {BATCH_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="pl-7 md:pl-0 relative flex flex-col gap-3"
                >
                  {/* Week marker + node dot on the 2px line */}
                  <div className="flex items-center md:flex-col md:items-start gap-2.5">
                    <span className="text-[14px] font-semibold text-volt md:min-h-[22px]">
                      {step.week}
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-4 h-4 rounded-pill bg-volt ring-4 ring-ink shrink-0 absolute left-0 top-1 md:static"
                    />
                  </div>

                  {/* Colored block sitting on the track */}
                  <div
                    className={`rounded-widget p-5 flex-1 flex flex-col justify-between gap-2.5 ${step.bg}`}
                  >
                    <span className="font-display text-[15px] font-bold">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="font-heading text-[18px] font-semibold leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[16px] text-ink/85 mt-1.5 leading-snug">
                        {step.note}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Catalog stat pills — real counts from /public/catalog */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {COURSES.length} courses
            </span>
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {MODULES.length} modules
            </span>
            <span className="rounded-pill bg-volt text-ink px-5 py-2 font-display text-[15px] font-bold">
              {INSTRUCTORS.length} instructors
            </span>
          </div>
        </div>
      </section>

      {/* 6. "04 — Verify a certificate" — --lilac-bg block, 7/5 split */}
      <section
        id="verify"
        className="rounded-panel bg-lilac-bg p-6 sm:p-10 lg:p-12 overflow-visible"
      >
        <div className="mx-auto max-w-[1280px]">
          <VerifyForm
            leftHeader={
              <div className="space-y-3">
                <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-electric">
                  04 — Verify a certificate
                </p>
                <h2 className="font-display font-semibold text-[clamp(1.75rem,3vw,2.75rem)] leading-tight text-ink">
                  Check any Forgeline graduate credential
                </h2>
                <p className="text-[16px] text-text max-w-[54ch]">
                  Enter a certificate ID to check completion standing, batch
                  date, and issuing instructor, or{" "}
                  <Link
                    href="/verify"
                    className="font-semibold text-electric hover:underline"
                  >
                    open the standalone verifier →
                  </Link>
                </p>
              </div>
            }
          />
        </div>
      </section>

      {/* 7. CTA BAND — solid --electric rounded block */}
      <section
        id="apply"
        data-surface="electric"
        className="rounded-panel bg-electric text-white p-6 sm:p-10 lg:p-12"
      >
        <div className="mx-auto max-w-[1280px] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <span className="inline-block rounded-pill bg-volt text-ink px-4 py-1 text-[14px] font-bold">
              ADMISSIONS DESK · JOHAR TOWN
            </span>
            <h2 className="font-display font-semibold text-[clamp(1.6rem,2.6vw,2.35rem)] leading-tight text-white">
              Questions about fees or batch timings? Talk to the front desk.
            </h2>
            <p className="text-[16px] text-white/85 max-w-[48ch]">
              Leave your phone number and chosen track. Our admissions
              coordinator calls back within one working day with instalment
              dates and lab seat availability.
            </p>
          </div>

          <div className="lg:col-span-6">
            {leadSubmitted ? (
              <div className="rounded-panel bg-surface text-ink p-6 space-y-2">
                <div className="inline-flex items-center gap-2 text-mint font-semibold text-[16px]">
                  <CheckCircle2 size={20} strokeWidth={2} />
                  <span>Request received</span>
                </div>
                <p className="text-[16px] text-text">
                  Thanks, <strong>{leadName}</strong>. Our front desk will reach
                  out to <strong>{leadPhone}</strong> with the next batch
                  timings.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLeadSubmitted(false);
                    setLeadName("");
                    setLeadPhone("");
                  }}
                  className="text-[14px] font-semibold text-electric underline pt-1"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleLeadSubmit}
                className="rounded-panel bg-surface text-ink p-5 sm:p-6 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Full name"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Your full name"
                  />
                  <Input
                    label="Phone number"
                    type="tel"
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(e.target.value)}
                    placeholder="0300 4189201"
                  />
                </div>
                <Select
                  label="Course interest"
                  value={leadCourse}
                  onChange={(e) => setLeadCourse(e.target.value)}
                  options={COURSES.map((c) => ({
                    value: c.id,
                    label: `${c.title} (${formatPKR(c.fee_pkr)})`,
                  }))}
                />
                {leadError && (
                  <p className="text-[14px] font-medium text-rose">
                    {leadError}
                  </p>
                )}
                <Button type="submit" variant="ink" fullWidth>
                  Request callback from front desk
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 8. FOOTER — --graphite inside --ink */}
      <footer
        data-surface="dark"
        className="rounded-panel bg-graphite text-white p-6 sm:p-10"
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-white/15">
            <div className="md:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-mark.svg"
                  alt="Forgeline Academy"
                  className="w-8 h-8 rounded-[10px]"
                />
                <span className="font-display text-[19px] font-bold text-white">
                  Forgeline Academy
                </span>
              </div>
              <p className="text-[16px] text-white/80 max-w-sm">
                42-B Block H3, Johar Town, Lahore · Mon–Sat, 10:00 AM – 8:00 PM
                PKT · admissions@forgeline.edu.pk
              </p>
            </div>

            <div className="space-y-2 text-[15px]">
              <p className="font-semibold text-white mb-2">Academy</p>
              <a
                href="#courses"
                className="block text-white/80 hover:text-volt"
              >
                Courses
              </a>
              <a
                href="#how-it-works"
                className="block text-white/80 hover:text-volt"
              >
                How a batch runs
              </a>
              <Link
                href="/verify"
                className="block text-white/80 hover:text-volt"
              >
                Verify certificate
              </Link>
            </div>

            <div className="space-y-2 text-[15px]">
              <p className="font-semibold text-white mb-2">Portal Access</p>
              <Link
                href="/login"
                className="block text-white/80 hover:text-volt"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="block text-white/80 hover:text-volt"
              >
                Create student account
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-[14px] text-white/75">
            <span>© 2026 Forgeline Academy. All rights reserved.</span>
            <span>Lahore Campus &amp; Live Remote Cohorts</span>
          </div>
        </div>
      </footer>

      {/* Course Detail Drawer */}
      <Drawer
        open={Boolean(selectedCourse)}
        onClose={() => setSelectedCourse(null)}
        title={selectedCourse?.title ?? "Course syllabus"}
        subtitle={`${selectedCourse?.category ?? ""} · ${
          selectedCourse?.duration_label ?? ""
        }`}
        widthClass="max-w-lg"
      >
        {selectedCourse && (
          <div className="space-y-6">
            <p className="text-[16px] text-text leading-relaxed">
              {selectedCourse.description}
            </p>

            <div className="rounded-row bg-canvas p-4 space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="text-muted">Lead instructor</span>
                <strong className="text-ink">
                  {drawerInstructor?.full_name ?? "Ayesha Tariq"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Batch timing</span>
                <strong className="text-ink">
                  {selectedCourse.schedule_summary}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Tuition &amp; instalments</span>
                <strong className="text-electric">
                  {formatPKR(selectedCourse.fee_pkr)} ·{" "}
                  {selectedCourse.instalments_count} instalments
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Next start date</span>
                <strong className="text-ink">
                  {selectedCourse.next_batch_date} ({selectedCourse.seats_left}{" "}
                  seats left)
                </strong>
              </div>
            </div>

            <div>
              <h3 className="font-heading text-[16px] font-semibold text-ink mb-3">
                Curriculum modules
              </h3>
              <div className="space-y-2.5">
                {drawerModules.map((mod) => {
                  const modLessons = drawerLessons.filter(
                    (l) => l.module_id === mod.id
                  );
                  return (
                    <div
                      key={mod.id}
                      className="rounded-row border border-line p-3.5"
                    >
                      <p className="font-semibold text-[15px] text-ink">
                        {mod.title}
                      </p>
                      <ul className="mt-2 space-y-1 text-[14px] text-muted">
                        {modLessons.map((les) => (
                          <li key={les.id}>
                            • Lesson {les.lesson_number}: {les.title} (
                            {les.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              variant="volt"
              fullWidth
              onClick={() => {
                setLeadCourse(selectedCourse.id);
                setSelectedCourse(null);
                document
                  .getElementById("apply")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Apply for {selectedCourse.title}
            </Button>
          </div>
        )}
      </Drawer>
    </LandingFrame>
  );
}
