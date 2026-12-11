"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Widget({
  title,
  countText,
  actionLabel,
  actionHref,
  onActionClick,
  rightSlot,
  children,
  className = "",
  noPadding = false,
}: {
  title?: string;
  countText?: string;
  actionLabel?: string;
  actionHref?: string;
  onActionClick?: () => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <section
      className={`rounded-widget bg-surface shadow-subtle ${
        noPadding ? "" : "p-5"
      } ${className}`}
    >
      {(title || rightSlot || actionLabel) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 ${
            noPadding ? "px-5 pt-5 pb-3" : "mb-4"
          }`}
        >
          <div className="flex items-baseline gap-2.5">
            {title && (
              <h2 className="font-heading text-[18px] sm:text-[20px] font-semibold text-ink leading-tight">
                {title}
              </h2>
            )}
            {countText && (
              <span className="text-[14px] font-medium text-muted">
                {countText}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {rightSlot}
            {actionLabel && actionHref && (
              <Link
                href={actionHref}
                className="inline-flex items-center gap-1 text-[14px] font-semibold text-electric hover:underline"
              >
                <span>{actionLabel}</span>
                <ArrowRight size={15} strokeWidth={1.75} />
              </Link>
            )}
            {actionLabel && !actionHref && onActionClick && (
              <button
                type="button"
                onClick={onActionClick}
                className="inline-flex items-center gap-1 text-[14px] font-semibold text-electric hover:underline"
              >
                <span>{actionLabel}</span>
                <ArrowRight size={15} strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export function StatWidget({
  label,
  value,
  meta,
  highlight = false,
  onClick,
}: {
  label: string;
  value: string | number;
  meta?: string;
  highlight?: boolean;
  onClick?: () => void;
}) {
  const inner = (
    <div
      className={`rounded-widget p-5 shadow-subtle h-full flex flex-col justify-between gap-3 transition-transform duration-150 ${
        highlight ? "bg-volt text-ink" : "bg-surface text-ink"
      } ${onClick ? "hover:scale-[0.99] cursor-pointer text-left w-full" : ""}`}
    >
      <span
        className={`text-[14px] font-medium ${
          highlight ? "text-ink/80" : "text-muted"
        }`}
      >
        {label}
      </span>
      <div className="font-display text-[24px] sm:text-[28px] font-semibold leading-none tracking-tight text-ink">
        {value}
      </div>
      {meta && (
        <span
          className={`text-[13px] font-semibold ${
            highlight ? "text-ink" : "text-electric"
          }`}
        >
          {meta}
        </span>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="w-full text-left">
        {inner}
      </button>
    );
  }
  return inner;
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {children}
    </div>
  );
}
