---
type: Agent Guide
title: internal Guide
description: Go package map under internal/, the pure core and impure shell split, and Go testing rules for diet.
tags: [agent-guide, go]
---

# `internal/` Guide

`internal/` holds the Go implementation that `cmd/diet` wires together. Create
a package when a milestone in `docs/plans/diet-mvp/milestones.md#milestones`
needs it; this guide fixes package boundaries ahead of the code. Tables,
columns, and internal structure stay undecided until that milestone.

## Package Map <a id="package-map"></a>

Pure core packages decide; shell packages load inputs, call the core, and
persist or send the result.

| Package | Owns | Kind |
| --- | --- | --- |
| `internal/meals` | meal entries, KST 7-day window, corrections and recompute | core |
| `internal/analysis` | job states, retry and Flex-to-standard decisions, budget arithmetic | core |
| `internal/photos` | size and aspect checks, resize and thumbnail targets | core |
| `internal/auth` | session expiry, invite and recovery token rules, roles | core |
| `internal/notify` | comment and notification recipients | core |
| `internal/stats` | goals and daily, weekly, monthly, and tag totals | core |
| `internal/<core>/store` | Postgres reads, writes, transactions, and locks for that core | shell |
| `internal/analysis/gemini`, `internal/analysis/jev` | external API clients behind budget reservation | shell |
| `internal/analysis/worker` | queue claim loop, leases, client calls | shell |
| `internal/photos/objectstore` | OCI Object Storage reads and writes | shell |
| `internal/auth/<protocol>` | WebAuthn and OAuth adapters | shell |
| `internal/httpapi` | routing, decoding, edge authorization, encoding | shell |
| `internal/db` | connection pool and migration runner | shell |

`cmd/diet` reads configuration, the clock, and the random source and passes
them down.

## Pure Core <a id="pure-core"></a>

- A core package takes time, randomness, and loaded data as arguments and
  returns decisions and new values. It does not log.
- `.golangci.yml` `depguard` rule `pure-core` rejects I/O imports (`os`,
  `net/http`, `database/sql`, `log/slog`, `crypto/rand`, Postgres, AWS, and
  Gemini SDKs) in packages directly under `internal/` other than
  `internal/db` and `internal/httpapi`, and `forbidigo` rejects `time.Now`
  outside `cmd/`.
- Keep decisions out of shell packages: a branch on business data in a shell
  belongs in the core.

## Go Testing <a id="go-testing"></a>

`docs/architecture/testing.md` holds the full rules; these are the Go
specifics.

- Test core packages with table-driven input/output tests and no doubles.
- Test `store` packages against real Postgres through `DIET_TEST_DSN`, each
  test in its own transaction or schema.
- Test `gemini`, `jev`, and `objectstore` against a local `net/http/httptest`
  server that records requests; `scripts/ci/test-isolation.sh` rejects real
  hosts in tests.
- Start race tests together with a barrier and assert the final Postgres
  invariant; `scripts/ci/go.sh` runs `go test -race ./...`.
- Helpers call `t.Helper()`; stateless tests call `t.Parallel()`; tests that
  share Postgres tables or call `t.Setenv` stay serial.
