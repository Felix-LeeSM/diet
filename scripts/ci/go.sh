#!/usr/bin/env bash
set -euo pipefail

# golangci-lint and go vet fail on a module with no packages; remove this guard once cmd/ exists.
if [ -z "$(find . -name '*.go' -not -path './web/*' -print -quit)" ]; then
  echo "go: no Go sources yet; skipped"
  exit 0
fi

golangci-lint fmt --diff ./...
golangci-lint run ./...
go test ./...
