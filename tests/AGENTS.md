---
type: Agent Guide
title: tests Guide
description: Cross-component and Playwright browser verification scripts for layout wrapping, 320px/150% sizing, and single-file prototype checks.
tags: [agent-guide, tests, browser]
---

# `tests/` Guide

Cross-component and browser verification scripts live here (`AGENTS.md#directory-structure-principles`). Component-local unit
tests stay beside the components under `web/src/`.

- `tests/browser_layout_test.py`: serves `web/build` with `vite preview` on
  port `4176` (or uses `DIET_PREVIEW_URL`, or serves the `DIET_PREVIEW_DIR`
  build copy), launches headless Chromium via Playwright, and asserts:
  - every same-origin CSS, JS, and image request on page load succeeds
    (`open_app` in `tests/browser_layout_test.py`), so a failed load is
    reported as `asset load failed` instead of a misleading layout failure;
  - 200-character unbroken user text keeps
    `document.documentElement.scrollWidth <= window.innerWidth` at `360px`+
    across meal cards, detail, comments, profile, trainer header, and sheets;
  - `320px` width at `150%` text size holds without horizontal overflow on
    `AuthMethodsSheet`, `UploadSheet`, `MealDetailView`, `LoginView`, and `P1`,
    and `CalendarSheet` `.week-nav-btn` meets the `44px` hit target;
  - `prototype/index.html` renders embedded meal photos over `file://` with
    zero page/console errors and invite-only auth rejection works.
- Run locally after UI changes: `pnpm -C web build:prototype && python3 tests/browser_layout_test.py`.
- When another session may rebuild `web/build` or holds port `4176`, copy the
  build and pass the copy: `cp -R web/build /tmp/diet-snap &&
  DIET_PREVIEW_DIR=/tmp/diet-snap python3 tests/browser_layout_test.py`. Use
  `DIET_PREVIEW_DIR` rather than serving the copy yourself with
  `python3 -m http.server`: its listen queue of 5 resets connections when
  several browsers load at once, and pages then render without CSS.
- Keep Playwright browser binaries optional in CI (`scripts/ci/all.sh`) until a
  dedicated browser CI job is added; do not commit screenshot artifacts here.
