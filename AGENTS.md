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

Planned runtime parts (`docs/plans/diet-mvp/architecture.md#architecture`):

- `app`: one Go binary that serves the HTTP API, runs the analysis workers,
  and embeds the SvelteKit static build from `web/`.
- `postgres`: the only database, owned by `app`.
- `caddy`: TLS termination and the only container that publishes ports
  (80/443).
- `alloy`: pushes logs and metrics to the Flick cluster Grafana stack.

External services: OCI Object Storage (`diet-photos`, `diet-backups` in
`ap-osaka-1`), TypeSafe AI Jev (`jev-1.14.0`), and Google Gemini (paid tier,
Flex first).

## Directory Structure Principles <a id="directory-structure-principles"></a>

- Split directories by ownership and reason to change, not by broad technical
  labels.
- Executable entrypoints live in `cmd/`; shared Go implementation lives in named
  `internal/*` packages laid out in `internal/AGENTS.md#package-map`. Avoid
  vague `common/`, `utils/`, `shared/`, or `lib/` directories.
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
- Agent workflow, issue/PR rules, OKF format, `path#anchor` references, or
  this guide: `docs/architecture/agent-workflow.md`.
- CI, workflows, or templates under `.github/`: `.github/AGENTS.md`.
- Docs placement: `docs/AGENTS.md`.
- Writing or changing a test: `docs/architecture/testing.md`.
- Adding a Go package: `internal/AGENTS.md#package-map`.

If `docs/work/active/*.md` exists and matches the current task, read it before
editing.

## Hard Rules

- Never log user names, invite tokens, social account identifiers, meal
  descriptions, comments, photo object keys, or decoded images. Log IDs and
  error codes only (`docs/plans/diet-mvp/architecture.md#security-privacy`).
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

## Development Principles <a id="development-principles"></a>

- Required quality gates live in CI and `scripts/ci/all.sh` once they exist, not
  in mandatory local git hooks.
- Keep source comments minimal. Write a comment only for what the code cannot
  show (a privacy invariant, the reason for a bound, an external-API
  workaround, an ordering requirement) and keep it to one line.
- Add shared abstractions only when they remove real duplication or stabilize a
  real contract.
- <a id="pure-core"></a>Write decision logic as pure functions (same input,
  same output, no I/O) and keep them apart from impure code that reads the
  clock, randomness, storage, network, or DOM and passes values in.
  `web/AGENTS.md#pure-core` and `internal/AGENTS.md#pure-core` name the
  directories and the lint rules that hold this split.
- Update `docs/plans/diet-mvp.md` (or its successor architecture doc) in the
  same PR as a behavior change.
- Every `AGENTS.md` statement must be explicit and self-contained: name the
  exact file, symbol, env var, command, or value with its path. No "as
  mentioned above" and no bare pronouns referring to another section.
- Point at part of a file as `path#anchor` (a `<a id>` marker in Markdown, a
  symbol name in source), never by line or section number;
  `docs/architecture/agent-workflow.md#references` defines the rule and
  `scripts/ci/docs.sh` enforces it with the OKF checks.
- UI rules (accessible names, 360px overflow, 150% text size, modal focus
  trap, popovers, `inert`, overlay animations) live in
  `web/AGENTS.md#ui-rules`.

## Testing Principles <a id="testing-principles"></a>

`docs/architecture/testing.md` holds the full rules, examples, and the lint
rules that enforce them; read it before writing or changing a test.

- A test fails only when a contract changes; a contract-preserving refactor
  leaves every test green.
- Assert the return value, then observable state; assert a sent request only
  at an unmanaged external boundary (Gemini, Jev, OCI Object Storage, logs).
- Use real collaborators and real Postgres; replace external APIs with local
  `net/http/httptest` fakes and use synthetic fixtures only.
- Derive expected values by hand and watch each new regression test fail
  before the fix.
