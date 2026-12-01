---
type: Architecture
title: Agent Workflow
description: GitHub issue/PR workflow, label rules, the subagent review gate, OKF v0.2 document format, and document size limits for diet.
tags: [architecture, workflow, okf, review-gate]
status: draft
---

# Agent Workflow

diet uses directory-local `AGENTS.md` files, OKF v0.2 metadata and indexes, and
temporary work notes instead of a project-wide memory tree. The workflow is
adapted from Flick (`Felix-LeeSM/flick-drop`, `docs/architecture/agent-workflow.md`).

## Entry Rule

1. Read root `AGENTS.md`.
2. Read the nearest `AGENTS.md` for files being changed.
3. Use root `index.md` to locate plans, architecture docs, and work notes.
4. Read matching `docs/work/active/*.md` when one exists.
5. Read the `docs/plans/diet-mvp.md` sections for the affected surface.

## Default Work Path

```text
user request
  -> inspect current repository and GitHub state
  -> find or create the milestone (M0-M3 in docs/plans/diet-mvp.md)
  -> find or create the issue
  -> define acceptance criteria
  -> create a branch from latest main
  -> implement within issue scope
  -> run local checks
  -> open PR
  -> pass GitHub checks
  -> pass the subagent review gate
  -> squash merge
```

Do not implement on `main` and do not commit directly to local `main`. Open one
PR per work unit; if a unit has no issue, create one so the PR can say
`Closes #number`.

## Milestones

GitHub milestones mirror `docs/plans/diet-mvp.md` section 5: `M1: Foundation`,
`M2: Logic`, `M3: UI and Integration`. M0 (external preparation) is tracked in
the plan, not as a GitHub milestone.

## Issues

An issue is the default unit of work: small enough for one PR, with goal, scope,
acceptance criteria, affected areas, required reading, test plan, and out of
scope (`.github/ISSUE_TEMPLATE/task.yml`).

## Branches

Branch names include the issue number: `feature/<n>-<slug>`, `fix/<n>-<slug>`,
`docs/<n>-<slug>`, `chore/<n>-<slug>`.

## Pull Requests

Every PR:

- targets `main`
- links an issue with `Closes #n`, `Fixes #n`, or `Resolves #n`
- has a milestone
- fills every section of `.github/pull_request_template.md`
- has no unchecked `- [ ]` items before merge
- stays within 10 changed files and 500 changed lines unless `Size exception:`
  explains why (initial scaffold, generated lockfiles, mechanical renames)
- has exactly one `type:*`, at least one `area:*`, and exactly one `risk:*`
  label

## Labels

Families: `type:*` (`feature`, `bug`, `docs`, `chore`), `area:*`, `risk:*`
(`low`, `medium`, `high`), `review:*` (`needed`, `approved`,
`changes-requested`).

Path to label mapping:

- `.github/*` -> `area:github`; `.github/workflows/*`, `scripts/ci/*` ->
  `area:ci` + `risk:medium` or higher
- `.agents/skills/pr-review/SKILL.md` -> `risk:high`
- `cmd/*`, `internal/httpapi/*` -> `area:api`
- `internal/analysis/*`, `internal/budget/*` -> `area:analysis` + `risk:medium`
  or higher
- `internal/photos/*`, object storage code -> `area:storage` + `risk:medium` or
  higher
- auth, sessions, authorization, privacy rules -> `area:security` +
  `risk:medium` or higher
- `deploy/*`, `compose*.yaml`, `Caddyfile` -> `area:deploy` + `risk:medium` or
  higher
- `web/*` -> `area:web`; `docs/*` -> `area:docs`

## Review Gate

A single GitHub account cannot approve its own PR, so review is label based.

1. Spawn a separate read-only reviewer subagent with
   `.agents/skills/pr-review/SKILL.md`.
2. Post the result as a PR comment containing `## diet Subagent Review`,
   `Decision: approve`, and `Head: <current PR head SHA>`.
3. Apply `review:approved` after the approving comment;
   `review:changes-requested` blocks merge.

The main agent must not treat its own implementation pass as the review. A new
commit invalidates the earlier comment; review the new head again. Until
`scripts/ci/review-gate.sh` and its workflow exist, the maintainer checks these
conditions by hand before merging.

## Work Notes

Use `docs/work/active/<date>-<slug>.md` only for multi-step work that needs a
side-channel decision log or verification evidence. When finished, move durable
conclusions into `docs/plans/` or `docs/architecture/` and delete the note.

## OKF v0.2 Format

- Every governed document starts with one YAML frontmatter block on line 1 with
  keys in order `type`, `title`, `description`, optional `tags` and `status`
  (`draft`, `stable`, `deprecated`).
- Root `index.md` carries only `okf_version: "0.2"`; subdirectory `index.md`
  files have no frontmatter. Each governed document is listed in its nearest
  ancestor `index.md` as `* [Title](relative/path.md) - Description`.

Type vocabulary: `Agent Guide` (`AGENTS.md`), `Architecture`
(`docs/architecture/*.md`), `Plan` (`docs/plans/*.md`), `Runbook`
(`docs/runbook/*.md`), `Work Note` (`docs/work/active/*.md`).

Exempt from frontmatter and index checks: `README.md`,
`.github/pull_request_template.md` (copied into PR bodies),
`.github/ISSUE_TEMPLATE/*`, `.agents/skills/*/SKILL.md` (skill validators reject
unknown keys), and `web/**` except `web/AGENTS.md`.

## Document Size Limits

Enforced by hand until `scripts/ci/agent-docs.sh` exists. Split a document and
link to the detail instead of deleting rules to fit.

| Target | Limit |
| --- | --- |
| Sum of the `AGENTS.md` chain from root to the deepest directory | 24 KiB |
| Root `AGENTS.md` | 10 KiB |
| Single subdirectory `AGENTS.md` | 8 KiB |
| Single `docs/**/*.md` document | 32 KiB |
