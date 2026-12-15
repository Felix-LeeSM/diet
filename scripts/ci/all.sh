#!/usr/bin/env bash
set -euo pipefail

scripts/ci/shell.sh
scripts/ci/docs.sh
scripts/ci/test-isolation.sh
scripts/ci/modal-dialog.sh
scripts/ci/tailwind.sh
scripts/ci/go.sh
scripts/ci/web.sh
