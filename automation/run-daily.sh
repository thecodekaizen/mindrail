#!/usr/bin/env bash
# MINDRAIL daily pipeline. Safe to re-run: it exits early if the date's edition exists.
#
#   automation/run-daily.sh [YYYY-MM-DD]           whole pipeline, editor = MINDRAIL_EDITOR_CMD or `claude -p`
#   automation/run-daily.sh prepare [YYYY-MM-DD]   stages 0–4, then print the editor brief (for an agent that IS the editor)
#   automation/run-daily.sh finish  [YYYY-MM-DD]   stages 8–13 on the agent's file; exit 2 = invalid, errors printed
#
# Prepare exits 3 when the date is already published (nothing to do).
#
# Environment:
#   MINDRAIL_EDITOR_CMD  command that reads the prompt on stdin and writes the edition file
#   MINDRAIL_PUSH=1      push the content commit (Vercel's GitHub integration then deploys)
#   MINDRAIL_SITE_URL    e.g. https://mindrail-pi.vercel.app, used to verify the deploy
set -euo pipefail
cd "$(dirname "$0")/.."

MODE=full
case "${1:-}" in prepare|finish) MODE=$1; shift ;; esac
DATE="${1:-$(date +%F)}"
Y=${DATE:0:4}; M=${DATE:5:2}; D=${DATE:8:2}
RUN="automation/.runs/$DATE"
OUT="$RUN/edition.json"
LOCK="automation/.runs/.lock"
PUBLISHED="content/editions/$Y/$M/$D/edition.json"
mkdir -p "$RUN"
exec > >(tee -a "$RUN/run.log") 2>&1
echo "=== $(date -Iseconds) $MODE for $DATE"

if ! mkdir "$LOCK" 2>/dev/null; then echo "another run is in progress ($LOCK)"; exit 1; fi
trap 'rmdir "$LOCK"' EXIT

prepare() {
  if [ -f "$PUBLISHED" ]; then
    echo "edition for $DATE already published; nothing to do"; return 3
  fi
  if git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
    git pull --ff-only --quiet || { echo "git pull failed; refusing to publish onto a diverged branch"; return 1; }
  fi
  [ -d node_modules ] || npm ci --silent --no-audit --no-fund
  # 1–3: collect, normalise, deduplicate (real URLs and dates only)
  npm run -s collect -- --date "$DATE"
  # 4: context for the editor
  NEXT=$(node -e 'const ix=require("./content/editions/index.json");console.log(Math.max(0,...ix.editions.map(e=>e.editionNumber))+1)')
  LATEST=$(node -e 'console.log(require("./content/latest.json").path.replace(/^\//,""))')
  npx tsx scripts/export-schema.ts >/dev/null
}

message() {
  cat automation/DAILY_EDITOR_PROMPT.md
  cat <<MSG

## This run
EDITION_DATE=$DATE
EDITION_NUMBER=$NEXT
SCHEMA=content/schemas/edition.schema.json
SAMPLE=$LATEST
INDEX=content/editions/index.json
CANDIDATES=$RUN/candidates.json
PRACTICE_SAMPLE=automation/samples/interview-sections.json
PLAYBOOK=automation/curriculum/INTERVIEW_PLAYBOOK.md
OUTPUT=$OUT

MSG
  npx tsx scripts/practice-coverage.ts --date "$DATE"
  if [ -n "${1:-}" ]; then printf '\n## Validator errors from the previous attempt (fix these)\n%s\n' "$1"; fi
}

validate() { npm run -s validate -- "$OUT" 2>&1; }

publish() {
  # 9–11: publish (atomic, never overwrites) and commit content only
  npm run -s publish-edition -- "$OUT" --commit
  npm run -s check-links -- "$DATE" || true
  npx tsx scripts/practice-coverage.ts --date "$DATE" --summary || true
  if [ "${MINDRAIL_PUSH:-0}" != "1" ]; then
    echo "committed locally; set MINDRAIL_PUSH=1 to push and deploy"; return 0
  fi
  git push --quiet
  echo "pushed; Vercel will deploy"
  # 12–13: verify the deployment serves the new edition
  [ -n "${MINDRAIL_SITE_URL:-}" ] || return 0
  for _ in $(seq 1 30); do
    # The pointer and the edition it points at, so a half-finished deploy doesn't count as live.
    # Capture first: with pipefail, `curl | grep -q` fails when grep exits early on a match.
    if grep -q "\"date\": *\"$DATE\"" <<<"$(curl -fsS "$MINDRAIL_SITE_URL/content/latest.json" 2>/dev/null)" &&
      grep -q "\"date\": *\"$DATE\"" <<<"$(curl -fsS "$MINDRAIL_SITE_URL/$PUBLISHED" 2>/dev/null)"; then
      echo "verified live at $MINDRAIL_SITE_URL"; return 0
    fi
    sleep 20
  done
  echo "WARNING: deployment not visible after 10 minutes"; return 1
}

editor() {
  if [ -n "${MINDRAIL_EDITOR_CMD:-}" ]; then
    eval "$MINDRAIL_EDITOR_CMD"
  else
    claude -p --permission-mode acceptEdits --allowedTools "Read,Write,WebFetch" --max-turns 60
  fi
}

case "$MODE" in
  prepare)
    prepare || exit $?
    echo "--- editor brief (write the edition to $OUT, then run: automation/run-daily.sh finish $DATE)"
    message
    ;;
  finish)
    if [ -f "$PUBLISHED" ]; then echo "edition for $DATE already published; nothing to do"; exit 0; fi
    [ -f "$OUT" ] || { echo "no candidate at $OUT"; exit 2; }
    if ! errors=$(validate); then echo "$errors" | tail -40; echo "INVALID: fix the errors above in $OUT and run finish again"; exit 2; fi
    echo "candidate valid"
    publish
    ;;
  full)
    prepare || { s=$?; [ $s = 3 ] && exit 0; exit $s; }
    # 5–8: generate, then validate with up to two repair rounds
    errors=""
    for attempt in 1 2 3; do
      echo "--- editor attempt $attempt"
      message "$errors" | editor
      if [ ! -f "$OUT" ]; then errors="No file was written to $OUT."; continue; fi
      if errors=$(validate); then echo "candidate valid"; break; fi
      echo "$errors" | tail -30
      if [ "$attempt" = 3 ]; then echo "giving up; last valid edition stays live"; exit 1; fi
    done
    publish
    ;;
esac
