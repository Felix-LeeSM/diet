---
type: Agent Guide
title: .github Guide
description: GitHub Actions boundaries, production Environment secrets, branch policy, and the manual-until-automated review gate for diet.
tags: [agent-guide, github, ci]
---

# `.github/` Guide

GitHub Actions should call `scripts/ci/*` instead of duplicating check logic.
CI is the required project gate; do not depend on local git hooks.

Planned workflows (`docs/plans/diet-mvp/milestones.md#m1` and
`docs/plans/diet-mvp/milestones.md#m3`):

- PR checks (`.github/workflows/ci.yml`, in place): `scripts/ci/all.sh`, which
  runs shellcheck, golangci-lint and `go test ./...`, and web `pnpm check`,
  `pnpm lint` (Biome), `pnpm test`, `pnpm build`. Tool versions come from
  `.mise.toml` through `jdx/mise-action`. Agent-doc structure checks are still
  planned.
- Image publish: a `v*` tag builds `linux/arm64` and pushes
  `haradwaith/diet:<tag>` with `DOCKERHUB_TOKEN`.
- Deploy: `workflow_dispatch` only, default branch only, `production`
  Environment, SSH to the Seoul host, `docker compose pull && up -d`, then
  `curl -fsS https://diet.makana.cc/healthz`.

Secrets and variables:

- Production secrets live only in the `production` Environment of
  `Felix-LeeSM/diet`: `GEMINI_API_KEY`, `TYPESAFE_API_KEY`, `DOCKERHUB_TOKEN`,
  `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `BACKUP_S3_ACCESS_KEY_ID`,
  `BACKUP_S3_SECRET_ACCESS_KEY`, `OAUTH_GOOGLE_CLIENT_ID`,
  `OAUTH_GOOGLE_CLIENT_SECRET`, `OAUTH_KAKAO_CLIENT_ID`,
  `OAUTH_KAKAO_CLIENT_SECRET`. Non-secret variables there: `S3_ENDPOINT`,
  `S3_REGION`, `S3_PHOTOS_BUCKET`, `S3_BACKUPS_BUCKET`.
- The `local` Environment holds only the local OAuth clients under the same
  four `OAUTH_*` names; `.env.example` lists every key a developer copies into
  `.env.local`.
- `DOCKERHUB_TOKEN` is a Docker Hub "Repo Read & Write" personal token for the
  `haradwaith` account; it can push to every `haradwaith/*` repository,
  including Flick's images. Read it only in the image publish job.
- Never enable shell tracing around secrets. Do not add `pull_request_target`
  triggers.

Repository policy:

- Work on topic branches and merge to `main` through PRs; keep squash merge as
  the default.
- The review gate is manual until `scripts/ci/review-gate.sh` exists: a PR
  needs a `## diet Subagent Review` comment with `Decision: approve` and the
  current head SHA before merge
  (`docs/architecture/agent-workflow.md#review-gate`).
