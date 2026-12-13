"use client";

import React from "react";
import { motion } from "framer-motion";

export function ProgressRing({
  value,
  size = 76,
  strokeWidth = 7,
  label,
  sublabel,
  tone = "electric",
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  tone?: "electric" | "mint" | "ink";
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    tone === "mint" ? "#1F9D55" : tone === "ink" ? "#0E0E10" : "#2F5BFF";

  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E8EEFF"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </svg>
        <span
          className={`absolute font-display font-semibold text-ink leading-none tracking-tight ${
            size >= 90 ? "text-[18px]" : "text-[14px]"
          }`}
        >
          {clamped}
          <span className="text-[0.72em]">%</span>
        </span>
      </div>
      {label && (
        <span className="text-[14px] font-semibold text-ink leading-tight">
          {label}
        </span>
      )}
      {sublabel && (
        <span className="text-[12px] text-muted leading-tight">{sublabel}</span>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "electric",
  trackTone = "electric-50",
  height = "h-2",
  ariaLabel,
}: {
  value: number;
  tone?: "electric" | "mint" | "volt" | "rose";
  trackTone?: "electric-50" | "canvas";
  height?: string;
  ariaLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillCls =
    tone === "mint"
      ? "bg-mint"
      : tone === "volt"
      ? "bg-volt"
      : tone === "rose"
      ? "bg-rose"
      : "bg-electric";
  const trackCls = trackTone === "canvas" ? "bg-canvas" : "bg-electric-50";

  return (
    <div
      className={`w-full rounded-pill overflow-hidden ${trackCls} ${height}`}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={`h-full rounded-pill ${fillCls}`}
        initial={{ width: "0%" }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}
