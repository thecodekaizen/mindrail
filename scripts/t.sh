#!/usr/bin/env bash
# Quiet test run: prints only failures and the summary line.
set -o pipefail
cd "$(dirname "$0")/.."
out=$(npx vitest run --reporter=dot "$@" 2>&1)
code=$?
if [ $code -ne 0 ]; then echo "$out" | tail -80; else echo "$out" | grep -E "Test Files|Tests " ; fi
exit $code
