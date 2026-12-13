"use client";

import React from "react";

export type TabItem = {
  id: string;
  label: string;
  badge?: string | number;
};

export function Tabs({
  items,
  value,
  onChange,
  className = "",
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-nowrap max-w-full items-center gap-1.5 overflow-x-auto rounded-pill bg-surface p-1.5 border border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-pill px-4 py-2 text-[14px] font-semibold transition-colors ${
              active
                ? "bg-ink text-white"
                : "text-text hover:bg-electric-50 hover:text-electric"
            }`}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={`rounded-pill px-2 py-0.5 text-[12px] font-bold ${
                  active ? "bg-volt text-ink" : "bg-canvas text-muted"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = "",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  className?: string;
}) {
  return (
    <div
      role="group"
      className={`inline-flex flex-nowrap max-w-full items-center gap-1 overflow-x-auto rounded-pill bg-canvas p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`shrink-0 rounded-pill px-4 py-2 text-[14px] font-semibold whitespace-nowrap transition-colors ${
              active
                ? "bg-electric text-white"
                : "text-text hover:text-ink"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
