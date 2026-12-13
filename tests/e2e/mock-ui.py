#!/usr/bin/env python3
"""UI journey tests for the local demo/mock frontend.

Run:  BASE_URL=http://localhost:3001 python3 tests/e2e/mock-ui.py

This verifies navigation, role guards, responsive layout, and basic accessible
names. It does NOT verify real Supabase Auth/API mode: the local frontend has no
NEXT_PUBLIC_SUPABASE_* env and therefore runs the demo data adapter.
"""
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse, parse_qs, unquote

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3001")
ART = Path(__file__).resolve().parent.parent / "artifacts"
ART.mkdir(parents=True, exist_ok=True)

CREDS = {
    "student": ("hamza.rauf@forgeline.edu.pk", "batch04-student", "/student"),
    "instructor": ("ayesha.tariq@forgeline.edu.pk", "mentor-forgeline", "/instructor"),
    "admin": ("bilal.ahmed@forgeline.edu.pk", "admin-lahore", "/admin"),
}
PAGES = {
    "student": ["/student", "/student/classes", "/student/schedule", "/student/assignments",
                "/student/messages", "/student/certificate", "/student/settings"],
    "instructor": ["/instructor", "/instructor/courses", "/instructor/assignments",
                   "/instructor/grading", "/instructor/announcements", "/instructor/messages",
                   "/instructor/settings"],
    "admin": ["/admin", "/admin/students", "/admin/instructors", "/admin/batches",
              "/admin/courses", "/admin/fees", "/admin/announcements", "/admin/messages",
              "/admin/settings"],
}
results = []
details = {}


def record(name, ok, detail, severity="High"):
    results.append({"name": name, "result": "PASS" if ok else "FAIL",
                    "severity": None if ok else severity, "detail": str(detail)[:500]})
    print(("PASS" if ok else "FAIL") + "  " + name + " — " + str(detail))


def login(page, role):
    email, password, home = CREDS[role]
    page.goto(f"{BASE}/login", wait_until="domcontentloaded")
    page.get_by_label("Email address").fill(email)
    page.locator('input[type="password"]').fill(password)
    page.get_by_role("button", name="Sign in").click()
    page.wait_for_url(re.compile(re.escape(home) + r"$"), timeout=15000)
    page.locator("h1").first.wait_for(state="visible", timeout=15000)
    return page.url


def login_demo_api(context, page, role):
    """The mock login UI has no role selector unless SHOW_DEMO_LOGINS is
    compiled in, and defaults to student. Exercise the same /api/mock-login
    endpoint directly so instructor/admin route guards can still be tested."""
    email, password, home = CREDS[role]
    resp = context.request.post(f"{BASE}/api/mock-login", data={
        "role": role, "email": email, "password": password,
    })
    if not resp.ok:
        raise RuntimeError(f"mock login failed for {role}: {resp.status} {resp.text()}")
    page.goto(f"{BASE}{home}", wait_until="domcontentloaded")
    page.locator("h1").first.wait_for(state="visible", timeout=15000)
    return page.url


def attach_errors(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    return errors


def a11y(page):
    return page.evaluate("""() => {
      const nameOf = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
      const inputs = [...document.querySelectorAll('input,select,textarea')];
      const unlabeledInputs = inputs.filter((el) => {
        if (el.type === 'hidden') return false;
        if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
        if (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) return false;
        return !el.closest('label');
      }).map((el) => el.outerHTML.slice(0, 120));
      const unnamedButtons = [...document.querySelectorAll('button')].filter((el) => !nameOf(el)).map((el) => el.outerHTML.slice(0, 120));
      const unnamedLinks = [...document.querySelectorAll('a')].filter((el) => !nameOf(el)).map((el) => el.outerHTML.slice(0, 160));
      const missingAlt = [...document.images].filter((img) => !img.hasAttribute('alt')).map((img) => img.src);
      return {
        h1Count: document.querySelectorAll('h1').length,
        unlabeledInputs, unnamedButtons, unnamedLinks, missingAlt,
        hasSkipLink: !!document.querySelector('a[href="#main-content"]'),
        mainLandmark: !!document.querySelector('main'),
        lang: document.documentElement.lang,
      };
    }""")


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])

        # Public pages / unauthenticated guard.
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        page = ctx.new_page()
        page.goto(f"{BASE}/", wait_until="domcontentloaded")
        page.locator("h1").first.wait_for(state="visible", timeout=10000)
        record("public landing page loads", page.locator("h1").first.is_visible(), page.url)
        page.goto(f"{BASE}/student", wait_until="domcontentloaded")
        page.wait_for_url(re.compile(r"/login"), timeout=10000)
        next_param = unquote(parse_qs(urlparse(page.url).query).get("next", [""])[0])
        record("unauthenticated student route redirects to login", "/login" in page.url and next_param == "/student", page.url)
        page.goto(f"{BASE}/verify/FGL-2026-0418", wait_until="domcontentloaded")
        body = page.locator("body").inner_text(timeout=5000)
        record("public certificate verification page renders", "FGL-2026-0418" in body or "certificate" in body.lower(), body[:160].replace("\n", " | "))
        ctx.close()

        # Each role: login, guard, all pages, accessibility.
        for role, home in (("student", "/student"), ("instructor", "/instructor"), ("admin", "/admin")):
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            errors = attach_errors(page)
            if role == "student":
                url = login(page, role)
                method = "UI form"
            else:
                url = login_demo_api(ctx, page, role)
                method = "demo API (UI role selector is disabled without SHOW_DEMO_LOGINS)"
            record(f"{role} can sign in and reach dashboard", url.endswith(home), f"{url} via {method}")

            # Cross-role guard: redirect to /unauthorized for other portals.
            other = "/admin" if role != "admin" else "/student"
            page.goto(f"{BASE}{other}", wait_until="domcontentloaded")
            try:
                page.wait_for_url(re.compile(r"/unauthorized"), timeout=8000)
                guarded = "/unauthorized" in page.url
            except Exception:
                guarded = False
            record(f"{role} is blocked from {other}", guarded, page.url)

            page_issues = {}
            for path in PAGES[role]:
                errors.clear()
                resp = page.goto(f"{BASE}{path}", wait_until="domcontentloaded")
                try:
                    page.locator("h1").first.wait_for(state="visible", timeout=10000)
                    h1 = page.locator("h1").first.inner_text().strip()
                except Exception:
                    h1 = ""
                page.wait_for_timeout(150)
                serious = [e for e in errors if "favicon.ico" not in e]
                a = a11y(page)
                page_issues[path] = {"status": resp.status if resp else None, "h1": h1[:80],
                                      "errors": serious[:5], "a11y": a}
                record(f"{role} {path} renders a heading", bool(h1) and (resp.status or 0) < 400,
                       f"status={resp.status if resp else None} h1={h1[:70]!r}")
                record(f"{role} {path} has no page/runtime errors", not serious, serious[:2])
                record(f"{role} {path} has no missing accessible names",
                       not a["unlabeledInputs"] and not a["unnamedButtons"] and not a["unnamedLinks"],
                       json.dumps({k: a[k] for k in ("unlabeledInputs", "unnamedButtons", "unnamedLinks")})[:300], "Low")
                record(f"{role} {path} has exactly one h1 and a main landmark",
                       a["h1Count"] == 1 and a["mainLandmark"], f"h1={a['h1Count']} main={a['mainLandmark']}", "Low")
            details[role] = page_issues
            ctx.close()

        # Mobile layout at an iPhone-class viewport (student).
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = ctx.new_page()
        login(page, "student")
        page.goto(f"{BASE}/student/classes", wait_until="domcontentloaded")
        page.locator("h1").first.wait_for(state="visible", timeout=10000)
        overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        record("mobile 390px layout has no horizontal overflow", overflow <= 1, f"overflow={overflow}px")
        record("mobile page keeps a visible heading", page.locator("h1").first.is_visible(), page.locator("h1").first.inner_text()[:80])
        ctx.close()

        browser.close()

    failed = [r for r in results if r["result"] == "FAIL"]
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed")
    (ART / "mock-ui.json").write_text(json.dumps({"base": BASE, "mode": "mock/demo", "results": results, "details": details}, indent=2))
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
