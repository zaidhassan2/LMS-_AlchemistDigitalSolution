"use client";

import React from "react";

export function Chip({
  active = false,
  onClick,
  darkSurface = false,
  children,
  className = "",
}: {
  active?: boolean;
  onClick?: () => void;
  darkSurface?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const base =
    "inline-flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-[14px] font-medium transition-colors duration-150";
  const tone = darkSurface
    ? active
      ? "bg-volt text-ink border border-volt"
      : "bg-transparent text-white border border-white/25 hover:border-volt hover:text-volt"
    : active
    ? "bg-electric text-white border border-electric"
    : "bg-surface text-text border border-line hover:border-electric hover:text-electric";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${base} ${tone} ${className}`}
      >
        {children}
      </button>
    );
  }
  return <span className={`${base} ${tone} ${className}`}>{children}</span>;
}

export function StatusPill({
  tone,
  children,
  className = "",
}: {
  tone: "mint" | "butter" | "rose" | "electric" | "volt" | "neutral";
  children: React.ReactNode;
  className?: string;
}) {
  const map = {
    mint: "bg-mint-bg text-mint",
    butter: "bg-butter-bg text-ink",
    rose: "bg-rose-bg text-rose",
    electric: "bg-electric-50 text-electric",
    volt: "bg-volt text-ink",
    neutral: "bg-canvas text-text",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[14px] font-semibold whitespace-nowrap ${map[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Badge({
  tone = "volt",
  children,
  className = "",
}: {
  tone?: "volt" | "electric" | "ink";
  children: React.ReactNode;
  className?: string;
}) {
  const cls =
    tone === "volt"
      ? "bg-volt text-ink"
      : tone === "electric"
      ? "bg-electric text-white"
      : "bg-ink text-white";
  return (
    <span
      className={`inline-flex items-center justify-center rounded-pill px-2.5 py-0.5 text-[12px] font-bold leading-5 ${cls} ${className}`}
    >
      {children}
    </span>
  );
}
