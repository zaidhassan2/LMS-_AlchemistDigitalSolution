"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { ScheduleEvent } from "@/lib/types";
import { StatusPill } from "@/components/ui/Badges";

const DAYS = [
  { label: "SUN", num: 6 },
  { label: "MON", num: 7 },
  { label: "TUE", num: 8 },
  { label: "WED", num: 9 },
  { label: "THU", num: 10 },
  { label: "FRI", num: 11 },
  { label: "SAT", num: 12 },
];

const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

const eventStyles: Record<ScheduleEvent["kind"], string> = {
  live: "bg-butter-bg border-l-4 border-butter text-ink",
  deadline: "bg-electric-50 border-l-4 border-electric text-ink",
  lab: "bg-mint-bg border-l-4 border-mint text-ink",
  review: "bg-lilac-bg border-l-4 border-ink text-ink",
};

export function WeekCalendar({ events }: { events: ScheduleEvent[] }) {
  const [viewMode, setViewMode] = useState<"Weekly" | "Daily">("Weekly");
  const [activeDay, setActiveDay] = useState<number>(5); // FRI 11 Dec
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(
    null
  );

  const visibleDays =
    viewMode === "Weekly" ? DAYS : [DAYS[activeDay] ?? DAYS[5]];

  return (
    <div className="rounded-widget bg-surface p-5 shadow-subtle relative">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex items-center gap-1 rounded-pill bg-canvas p-1">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setActiveDay((d) => Math.max(0, d - 1))}
            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => setActiveDay(5)}
            className="px-3.5 py-1 text-[14px] font-semibold text-ink hover:text-electric"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next day"
            onClick={() => setActiveDay((d) => Math.min(6, d + 1))}
            className="w-8 h-8 rounded-pill bg-surface text-ink inline-flex items-center justify-center hover:bg-electric-50"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-[14px] font-semibold text-ink">
          <span className="sr-only">Calendar view mode</span>
          <select
            aria-label="Calendar view mode"
            value={viewMode}
            onChange={(e) =>
              setViewMode(e.target.value as "Weekly" | "Daily")
            }
            className="h-9 rounded-pill bg-canvas px-4 text-[14px] font-semibold text-ink border border-line"
          >
            <option value="Weekly">Weekly</option>
            <option value="Daily">Daily</option>
          </select>
        </label>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto">
        <div className={viewMode === "Weekly" ? "min-w-[640px]" : "w-full"}>
          {/* Day Headers */}
          <div
            className="grid gap-2 pb-3 border-b border-line"
            style={{
              gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
            }}
          >
            <div />
            {visibleDays.map((day) => {
              const dayIdx = DAYS.findIndex((d) => d.num === day.num);
              const isSelected = dayIdx === activeDay;
              return (
                <button
                  key={day.num}
                  type="button"
                  onClick={() => setActiveDay(dayIdx)}
                  className={`flex flex-col items-center py-1.5 rounded-row transition-colors ${
                    isSelected
                      ? "text-electric border-b-2 border-electric"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <span className="text-[11px] font-bold tracking-[0.06em]">
                    {day.label}
                  </span>
                  <span
                    className={`font-display text-[17px] font-semibold mt-0.5 ${
                      isSelected ? "text-electric" : "text-ink"
                    }`}
                  >
                    {day.num}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Hour rows */}
          <div className="divide-y divide-line">
            {HOURS.map((hour) => {
              const label = `${String(hour).padStart(2, "0")}:00`;
              return (
                <div
                  key={hour}
                  className="grid gap-2 min-h-[54px] items-stretch"
                  style={{
                    gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="text-[12px] font-medium text-muted py-2">
                    {label}
                  </div>
                  {visibleDays.map((day) => {
                    const dayIdx = DAYS.findIndex((d) => d.num === day.num);
                    const cellEvents = events.filter(
                      (ev) => ev.day_index === dayIdx && ev.start_hour === hour
                    );
                    return (
                      <div key={`${day.num}-${hour}`} className="py-1">
                        {cellEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={`w-full text-left rounded-row px-2.5 py-2 transition-transform hover:scale-[0.99] ${eventStyles[ev.kind]}`}
                          >
                            <p className="text-[12px] font-bold leading-tight truncate">
                              {ev.title}
                            </p>
                            <p className="text-[11px] text-text mt-0.5 truncate">
                              {ev.course_title}
                            </p>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Event Detail Popover */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-label={selectedEvent.title}
          className="mt-4 rounded-widget bg-ink text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <StatusPill tone="volt">{selectedEvent.course_title}</StatusPill>
              <span className="text-[13px] text-white/75">
                {String(selectedEvent.start_hour).padStart(2, "0")}:00 –{" "}
                {String(
                  selectedEvent.start_hour + selectedEvent.duration_hours
                ).padStart(2, "0")}
                :00
              </span>
            </div>
            <h4 className="font-heading text-[18px] font-semibold text-white">
              {selectedEvent.title}
            </h4>
            <p className="text-[14px] text-white/75 mt-0.5">
              {selectedEvent.instructor_name} · {selectedEvent.room_label}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedEvent.join_url && (
              <a
                href={selectedEvent.join_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-pill bg-volt text-ink px-4 py-2 text-[14px] font-semibold hover:opacity-95"
              >
                <span>Join live room</span>
                <ExternalLink size={15} strokeWidth={1.75} />
              </a>
            )}
            <button
              type="button"
              aria-label="Close session details"
              onClick={() => setSelectedEvent(null)}
              className="w-9 h-9 rounded-pill bg-white/15 text-white inline-flex items-center justify-center hover:bg-white/25"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function MiniCalendar({ events }: { events: ScheduleEvent[] }) {
  const [selectedDate, setSelectedDate] = useState(11);
  const [expanded, setExpanded] = useState(false);

  // Dec 2026 starts on Tuesday (offset 2 in SUN..SAT)
  const blanks = [0, 1];
  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);
  const eventDates = new Set(events.map((e) => e.date_num));

  const shownUpcoming = expanded ? events : events.slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading text-[16px] font-semibold text-ink">
            December 2026
          </h3>
          <span className="text-[12px] font-semibold text-muted">
            Selected: {selectedDate} Dec
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted mb-1.5">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {blanks.map((b) => (
            <span key={`blank-${b}`} />
          ))}
          {daysInMonth.map((day) => {
            const isSelected = day === selectedDate;
            const hasEvent = eventDates.has(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`relative h-8 rounded-[10px] text-[13px] font-semibold transition-colors ${
                  isSelected
                    ? "bg-electric text-white"
                    : "text-ink hover:bg-electric-50"
                }`}
              >
                {day}
                {hasEvent && (
                  <span
                    className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-pill ${
                      isSelected ? "bg-volt" : "bg-volt ring-1 ring-ink/20"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-line">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading text-[15px] font-semibold text-ink">
            Upcoming classes
          </h3>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[13px] font-semibold text-electric hover:underline"
          >
            {expanded ? "Show less ▴" : "See more ▾"}
          </button>
        </div>

        <div className="space-y-2.5">
          {shownUpcoming.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center gap-3 rounded-row bg-canvas px-3 py-2.5"
            >
              <span
                className={`w-3 h-8 rounded-pill shrink-0 ${
                  ev.kind === "live"
                    ? "bg-volt"
                    : ev.kind === "lab"
                    ? "bg-mint"
                    : "bg-electric"
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink truncate">
                  {ev.title}
                </p>
                <p className="text-[12px] text-muted">
                  {ev.date_num} Dec · {String(ev.start_hour).padStart(2, "0")}:00
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
