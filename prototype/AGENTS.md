---
type: Agent Guide
title: prototype Guide
description: Boundary for the self-contained single-file HTML prototype under prototype/, generated from the SvelteKit app in web/.
tags: [agent-guide, prototype]
---

# `prototype/` Guide

`prototype/index.html` is a self-contained single-file HTML build produced from
`web/` (`pnpm -C web build:prototype`, which runs `vite build --mode single`
with SvelteKit `bundleStrategy: 'inline'` and base64-inlined images). It opens
directly over `file://` or HTTP with zero external files and includes all layout
(`P1`~`P8`), report (`D1`~`D4`), palette (`T1`~`T10`), toast (`N1`~`N6`), Safari (`S0`~`S3`), nav
(`B1`~`B4`), and role/auth (`R1`~`R6`) variants.

- Source components live in `web/src/`; regenerate `prototype/index.html` via
  `pnpm -C web build:prototype` instead of editing `prototype/index.html` by
  hand.
- Keep `prototype/` excluded from the Go binary (`web/build/`) and
  `scripts/ci/web.sh` checks.
- Do not commit screenshot dumps or temporary Playwright helper scripts into
  `prototype/`.
- When a UI decision becomes final, keep the behavior contract updated in
  `docs/plans/diet-mvp.md` alongside the production components in `web/src/`.
- Before starting production Caddy, identify the preview via `docker ps` and
  `docker inspect`. Run `docker compose down` only in the confirmed preview
  project directory if the preview occupies ports 80/443.
