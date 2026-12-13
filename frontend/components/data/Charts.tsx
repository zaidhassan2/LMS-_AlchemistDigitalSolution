"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Widget } from "./Widget";

export type BarDatum = {
  label: string;
  value: number;
  isBest?: boolean;
};

function CustomBarTooltip({
  active,
  payload,
  unit = "%",
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: BarDatum }>;
  unit?: string;
}) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-pill bg-ink px-3 py-1 text-[13px] font-bold text-white">
      {payload[0].value}
      {unit}
    </div>
  );
}

export function BarChartWidget({
  title,
  countText,
  data,
  footerText,
  unit = "%",
  bestColor = "#2F5BFF",
}: {
  title: string;
  countText?: string;
  data: BarDatum[];
  footerText?: string;
  unit?: string;
  bestColor?: string;
}) {
  const bestItem = data.find((d) => d.isBest);

  return (
    <Widget
      title={title}
      countText={countText}
      rightSlot={
        bestItem ? (
          <span className="rounded-pill bg-ink px-2.5 py-0.5 text-[12px] font-bold text-white">
            Best · {bestItem.value}
            {unit}
          </span>
        ) : undefined
      }
    >
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 14, right: 4, left: -24, bottom: 0 }}
            barCategoryGap="24%"
          >
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7D828C", fontSize: 13 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7D828C", fontSize: 12 }}
              domain={[0, 100]}
            />
            <Tooltip
              cursor={{ fill: "#E8EEFF", radius: 10 }}
              content={<CustomBarTooltip unit={unit} />}
            />
            <Bar dataKey="value" radius={[12, 12, 12, 12]} maxBarSize={36}>
              {data.map((entry, idx) => (
                <Cell
                  key={`bar-${idx}`}
                  fill={entry.isBest ? bestColor : "#63CFF2"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {footerText && (
        <p className="mt-3 pt-3 border-t border-line text-[14px] font-medium text-muted">
          {footerText}
        </p>
      )}
    </Widget>
  );
}

export type CapsuleWeek = {
  monthLabel: string;
  days: { day: string; video: number; assignments: number; quizzes: number }[];
};

export function CapsuleBarChart({
  title = "Time spent learning",
  weeks,
}: {
  title?: string;
  weeks: CapsuleWeek[];
}) {
  const [weekIdx, setWeekIdx] = useState(0);
  const currentWeek = weeks[weekIdx] ?? weeks[0];

  const totalHours = currentWeek.days.reduce(
    (sum, d) => sum + d.video + d.assignments + d.quizzes,
    0
  );

  return (
    <Widget
      title={title}
      countText={`${totalHours.toFixed(1)} hrs`}
      rightSlot={
        <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-pill bg-electric" />
            Video
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-pill bg-rose" />
            Assignments
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-pill bg-mint" />
            Quizzes
          </span>
        </div>
      }
    >
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={currentWeek.days}
            margin={{ top: 14, right: 4, left: -24, bottom: 0 }}
            barGap={4}
          >
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7D828C", fontSize: 13 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7D828C", fontSize: 12 }}
              unit="h"
            />
            <Tooltip
              cursor={{ fill: "#F3F4F7", radius: 8 }}
              contentStyle={{
                backgroundColor: "#0E0E10",
                border: "none",
                borderRadius: "14px",
                color: "#FFFFFF",
                fontSize: "13px",
              }}
            />
            <Bar
              dataKey="video"
              name="Video (hrs)"
              fill="#2F5BFF"
              radius={[99, 99, 99, 99]}
              maxBarSize={10}
            />
            <Bar
              dataKey="assignments"
              name="Assignments (hrs)"
              fill="#E0435E"
              radius={[99, 99, 99, 99]}
              maxBarSize={10}
            />
            <Bar
              dataKey="quizzes"
              name="Quizzes (hrs)"
              fill="#1F9D55"
              radius={[99, 99, 99, 99]}
              maxBarSize={10}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
        <span className="text-[14px] font-medium text-muted">
          {currentWeek.monthLabel}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() =>
              setWeekIdx((i) => Math.min(weeks.length - 1, i + 1))
            }
            disabled={weekIdx >= weeks.length - 1}
            className="w-8 h-8 rounded-pill bg-canvas text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric disabled:opacity-40"
          >
            <ChevronLeft size={16} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => setWeekIdx((i) => Math.max(0, i - 1))}
            disabled={weekIdx <= 0}
            className="w-8 h-8 rounded-pill bg-canvas text-ink inline-flex items-center justify-center hover:bg-electric-50 hover:text-electric disabled:opacity-40"
          >
            <ChevronRight size={16} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </Widget>
  );
}

export type DonutSlice = {
  name: string;
  value: number;
  color: string;
};

export function Donut({
  title,
  centerValue,
  centerLabel,
  slices,
}: {
  title: string;
  centerValue: string;
  centerLabel?: string;
  slices: DonutSlice[];
}) {
  return (
    <Widget title={title}>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-5">
        <div className="relative w-40 h-40 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                innerRadius={50}
                outerRadius={70}
                paddingAngle={slices.filter((s) => s.value > 0).length > 1 ? 4 : 0}
                cornerRadius={8}
                stroke="none"
              >
                {slices.map((s, idx) => (
                  <Cell key={`slice-${idx}`} fill={s.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0E0E10",
                  border: "none",
                  borderRadius: "14px",
                  color: "#FFFFFF",
                  fontSize: "13px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="font-display text-[20px] font-semibold text-ink leading-none">
              {centerValue}
            </span>
            {centerLabel && (
              <span className="text-[12px] text-muted mt-1">{centerLabel}</span>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2.5 flex-1 min-w-[160px]">
          {slices.map((s) => (
            <div
              key={s.name}
              className="flex items-center justify-between text-[14px]"
            >
              <span className="inline-flex items-center gap-2 text-text font-medium">
                <span
                  className="w-3 h-3 rounded-pill shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                {s.name}
              </span>
              <span className="font-semibold text-ink">{s.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </Widget>
  );
}
