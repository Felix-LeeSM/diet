#!/usr/bin/env bash
set -euo pipefail

scripts/ci/shell.sh
python3 -B scripts/ci/test_review_gate.py
scripts/ci/go.sh
scripts/ci/web.sh
