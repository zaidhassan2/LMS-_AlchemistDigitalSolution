"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export function LandingFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink p-3 md:p-6 overflow-x-clip">
      <a
        href="#landing-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-pill focus:bg-volt focus:px-5 focus:py-2.5 focus:text-[14px] focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>
      <div id="landing-content" className="w-full space-y-4">
        {children}
      </div>
    </div>
  );
}

export function LandingNav() {
  const pathname = usePathname();
  const onLanding = pathname === "/";
  const sectionHref = (hash: string) => (onLanding ? hash : `/${hash}`);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    const first = drawerRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  return (
    <header className="rounded-panel bg-surface px-5 sm:px-8 py-3.5">
      <div className="mx-auto max-w-[1280px]">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-mark.svg"
              alt="Forgeline Academy"
              className="w-8 h-8 rounded-[10px] shrink-0"
            />
            <span className="font-display text-[19px] font-bold tracking-tight text-ink">
              Forgeline
            </span>
          </Link>

          <nav
            aria-label="Primary landing navigation"
            className="hidden lg:flex items-center gap-7 text-[15px] font-semibold text-ink"
          >
            <a href={sectionHref("#courses")} className="hover:text-electric transition-colors">
              Courses
            </a>
            <a
              href={sectionHref("#how-it-works")}
              className="hover:text-electric transition-colors"
            >
              How it works
            </a>
            <a href={sectionHref("#verify")} className="hover:text-electric transition-colors">
              Verify certificate
            </a>
            <Link
              href="/login"
              className="hover:text-electric transition-colors"
            >
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={sectionHref("#apply")}
              className="hidden sm:inline-flex items-center justify-center rounded-pill bg-electric text-white px-5 h-10 text-[14px] font-semibold hover:opacity-95 active:scale-[0.97] transition-transform"
            >
              Apply for Batch 05
            </a>

            <button
              type="button"
              aria-label={
                menuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden w-10 h-10 rounded-pill bg-canvas text-ink inline-flex items-center justify-center"
            >
              {menuOpen ? (
                <X size={20} strokeWidth={1.75} />
              ) : (
                <Menu size={20} strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {menuOpen && (
          <div
            ref={drawerRef}
            className="lg:hidden mt-4 pt-4 border-t border-line flex flex-col gap-2"
          >
            <a
              href={sectionHref("#courses")}
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Courses
            </a>
            <a
              href={sectionHref("#how-it-works")}
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              How it works
            </a>
            <a
              href={sectionHref("#verify")}
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Verify certificate
            </a>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="rounded-row px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-electric-50"
            >
              Sign in
            </Link>
            <a
              href={sectionHref("#apply")}
              onClick={() => setMenuOpen(false)}
              className="mt-1 inline-flex items-center justify-center rounded-pill bg-electric text-white h-11 text-[15px] font-semibold"
            >
              Apply for Batch 05
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
