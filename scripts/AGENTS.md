---
type: Agent Guide
title: scripts Guide
description: Repository check scripts under scripts/ci that CI and local runs share.
tags: [agent-guide, ci]
---

# `scripts/` Guide

`scripts/ci/*.sh` hold every required check. `.github/workflows/ci.yml` and the
local `mise run check` task both call `scripts/ci/all.sh`, which runs
`scripts/ci/shell.sh` (bash -n and shellcheck), `scripts/ci/go.sh`
(golangci-lint fmt and run with `.golangci.yml`, then `go test ./...`), and
`scripts/ci/web.sh` (`web/` check, lint, test, build).

- Run scripts from the repository root; they use repository-relative paths.
- Tools come from the repository-root `.mise.toml`; scripts do not install them.
- Add a new check as its own `scripts/ci/<name>.sh` and call it from
  `scripts/ci/all.sh` instead of adding steps to the workflow file.
