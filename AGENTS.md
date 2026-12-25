---
type: Agent Guide
title: diet Agent Guide
description: Root guide for diet project shape, directory principles, required reading, hard privacy and cost rules, and development standards.
tags: [agent-guide, root]
---

# diet Agent Guide

Read this file first, then read the nearest `AGENTS.md` for the directory you
will change. Browse every governed document from the repository-root
`index.md`.

## Project Shape

diet is a small private meal-logging web app served at `diet.makana.cc` for
about five invited users. The MVP scope, decisions, data model, and milestones
live in `docs/plans/diet-mvp.md`; until implementation lands, that plan is the
source of truth for behavior.

Planned runtime parts (`docs/plans/diet-mvp.md`, section 4):

- `app`: one Go binary that serves the HTTP API, runs the analysis workers,
  and embeds the SvelteKit static build from `web/`.
- `postgres`: the only database, owned by `app`.
- `caddy`: TLS termination and the only container that publishes ports
  (80/443).
- `alloy`: pushes logs and metrics to the Flick cluster Grafana stack.

External services: OCI Object Storage (`diet-photos`, `diet-backups` in
`ap-osaka-1`), TypeSafe AI Jev (`jev-1.14.0`), and Google Gemini (paid tier,
Flex first).

## Directory Structure Principles

- Split directories by ownership and reason to change, not by broad technical
  labels.
- Executable entrypoints live in `cmd/`; shared Go implementation lives in named
  `internal/*` packages. Avoid vague `common/`, `utils/`, `shared/`, or `lib/`
  directories.
- The frontend lives in `web/`. Do not add a separate frontend server; the Go
  binary serves the static build.
- Component-local tests live beside the component. Cross-component and browser
  e2e tests live in `tests/`.
- A new persistent directory gets a local `AGENTS.md` that explains its
  boundary, listed in the nearest `index.md`.

## Product Principles

- diet serves a handful of people who know each other. Prefer a smaller surface
  over generality: no public sign-up, no push notifications, no payments.
- The core loop is: upload a meal, get an estimate, correct it, discuss it with
  a trainer.
- Admin screens never show meal content. The operator can still read the
  database and bucket; say so plainly instead of implying secrecy.
- Show only user-facing interface language and recovery actions (such as retry
  or feedback submission) on trainee and trainer screens even when analysis
  fails; reserve internal component names (`jev-1.14.0`, `Gemini`, `LLM`),
  storage names (Postgres, `diet-photos`), and raw error codes (`E_*`) for the
  admin screen and server logs.

## Required Reading

- Any behavior, schema, or API change: `docs/plans/diet-mvp.md`.
- Agent workflow, issue/PR rules, OKF format, or this guide:
  `docs/architecture/agent-workflow.md`.
- CI, workflows, or templates under `.github/`: `.github/AGENTS.md`.
- Docs placement: `docs/AGENTS.md`.

If `docs/work/active/*.md` exists and matches the current task, read it before
editing.

## Hard Rules

- Never log user names, invite tokens, social account identifiers, meal
  descriptions, comments, photo object keys, or decoded images. Log IDs and
  error codes only (`docs/plans/diet-mvp.md`, section 4.4).
- Never send user content to an unpaid Gemini tier. Every Gemini call goes
  through the budget reservation path; no code path may call Gemini or Jev
  without it.
- Never commit API keys, S3 keys, SSH keys, `.env` files, database dumps, or
  backups. Production values live in the GitHub `production` Environment of
  `Felix-LeeSM/diet`.
- Photo bytes reach a browser only through the authorization-checked photo
  endpoint, never through a public or presigned bucket URL.
- Do not publish container ports other than Caddy's 80/443; Docker-published
  ports bypass the host's iptables `INPUT` rules.
- Before starting the production `compose.yaml` Caddy service on
  `instance-20260614-2230` (SSH `haradwaith-minecraft`, `132.145.95.123`), stop
  the prototype preview Caddy (`diet-preview-caddy`) occupying ports 80/443 by
  running `cd /opt/diet-preview && docker compose down`.

## Development Principles

- Required quality gates live in CI and `scripts/ci/all.sh` once they exist, not
  in mandatory local git hooks.
- Keep source comments minimal. Write a comment only for what the code cannot
  show (a privacy invariant, the reason for a bound, an external-API
  workaround, an ordering requirement) and keep it to one line.
- Add shared abstractions only when they remove real duplication or stabilize a
  real contract.
- Update `docs/plans/diet-mvp.md` (or its successor architecture doc) in the
  same PR as a behavior change.
- Every `AGENTS.md` statement must be explicit and self-contained: name the
  exact file, symbol, env var, command, or value with its path. No "as
  mentioned above" and no bare pronouns referring to another section.
- Every interactive element exposes an accessible name. Icon-only buttons carry
  `aria-label`; inputs use `<label for>` or `aria-label`; decorative icons next
  to visible text get `aria-hidden="true"`.
- User-controlled text (meal descriptions, food names, comments, display names)
  never widens the page at 360px wide or wider: wrap with
  `[overflow-wrap:anywhere]`, truncate single-line values with `truncate` plus
  `title`, and give page-level grids `grid-cols-[minmax(0,1fr)]`. A component
  that renders user text gets a browser check with a 200-character unbroken
  value asserting `document.documentElement.scrollWidth <= innerWidth`.
- Layouts hold at 150% text size at 320px wide or wider.
- Animate overlays and transient surfaces (modals, bottom sheets, toasts,
  popovers, dropdown menus) on both mount and unmount by default unless a task
  explicitly opts out; use explicit properties (`opacity`, `transform`) instead of
  `transition-all` and honor `@media (prefers-reduced-motion: reduce)`.

## Contribution rules

- For every change, including docs and urgent fixes, use one linked worktree
  per issue via `scripts/worktree.sh` and a PR to `main`. Keep unrelated
  changes in their original worktrees. Never push or commit directly to `main`.
- Follow `docs/architecture/agent-workflow.md#review-gate`. Use a separate
  clean-context local reviewer. Never request GitHub Codex bot reviews.
  Only `scripts/merge.sh` may merge after both required checks pass.
