---
type: Agent Guide
title: tests Guide
description: Cross-component and Playwright browser verification scripts for layout wrapping, 320px/150% sizing, and single-file prototype checks.
tags: [agent-guide, tests, browser]
---

# `tests/` Guide

Cross-component and browser verification scripts live here (`AGENTS.md`,
"Directory Structure Principles"). Component-local unit tests stay beside the
components under `web/src/`.

- `tests/browser_layout_test.py`: builds (`pnpm -C web build` if needed when
  started locally) or accepts `DIET_PREVIEW_URL`, launches headless Chromium via
  Playwright, and asserts:
  - 200-character unbroken user text keeps
    `document.documentElement.scrollWidth <= window.innerWidth` at `360px`+
    across meal cards, detail, comments, profile, trainer header, and sheets;
  - `320px` width at `150%` text size holds without horizontal overflow on
    `AuthMethodsSheet`, `UploadSheet`, `MealDetailView`, `LoginView`, and `P1`,
    and `CalendarSheet` `.week-nav-btn` meets the `44px` hit target;
  - `prototype/index.html` renders embedded meal photos over `file://` with
    zero page/console errors and invite-only auth rejection works.
- Run locally after UI changes: `pnpm -C web build:prototype && python3 tests/browser_layout_test.py`.
- Keep Playwright browser binaries optional in CI (`scripts/ci/all.sh`) until a
  dedicated browser CI job is added; do not commit screenshot artifacts here.
