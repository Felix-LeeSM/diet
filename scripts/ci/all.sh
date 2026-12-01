#!/usr/bin/env bash
set -euo pipefail

scripts/ci/shell.sh
scripts/ci/go.sh
scripts/ci/web.sh
