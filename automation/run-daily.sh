#!/usr/bin/env bash
# MINDRAIL daily pipeline. Safe to re-run: it exits early if today's edition exists.
#
#   automation/run-daily.sh [YYYY-MM-DD]
#
# Environment:
#   MINDRAIL_EDITOR_CMD  command that reads the prompt on stdin and writes the edition file
#                        (default: Claude Code headless, see editor() below)
#   MINDRAIL_PUSH=1      push the content commit (Vercel's GitHub integration then deploys)
#   MINDRAIL_SITE_URL    e.g. https://mindrail.vercel.app, used to verify the deploy
set -euo pipefail
cd "$(dirname "$0")/.."

DATE="${1:-$(date +%F)}"
Y=${DATE:0:4}; M=${DATE:5:2}; D=${DATE:8:2}
RUN="automation/.runs/$DATE"
OUT="$RUN/edition.json"
LOCK="automation/.runs/.lock"
mkdir -p "$RUN"
exec > >(tee -a "$RUN/run.log") 2>&1
echo "=== $(date -Iseconds) run for $DATE"

if ! mkdir "$LOCK" 2>/dev/null; then echo "another run is in progress ($LOCK)"; exit 1; fi
trap 'rmdir "$LOCK"' EXIT

if [ -f "content/editions/$Y/$M/$D/edition.json" ]; then
  echo "edition for $DATE already published; nothing to do"; exit 0
fi

if git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
  git pull --ff-only --quiet || { echo "git pull failed; refusing to publish onto a diverged branch"; exit 1; }
fi
[ -d node_modules ] || npm ci --silent --no-audit --no-fund

# 1–3: collect, normalise, deduplicate (real URLs and dates only)
npm run -s collect -- --date "$DATE"

# 4: context for the editor
NEXT=$(node -e 'const ix=require("./content/editions/index.json");console.log(Math.max(0,...ix.editions.map(e=>e.editionNumber))+1)')
LATEST=$(node -e 'console.log(require("./content/latest.json").path.replace(/^\//,""))')
npx tsx scripts/export-schema.ts >/dev/null

editor() {
  if [ -n "${MINDRAIL_EDITOR_CMD:-}" ]; then
    eval "$MINDRAIL_EDITOR_CMD"
  else
    claude -p --permission-mode acceptEdits --allowedTools "Read,Write,WebFetch" --max-turns 60
  fi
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
OUTPUT=$OUT
MSG
  if [ -n "${1:-}" ]; then printf '\n## Validator errors from the previous attempt (fix these)\n%s\n' "$1"; fi
}

# 5–8: generate, then validate with up to two repair rounds
errors=""
for attempt in 1 2 3; do
  echo "--- editor attempt $attempt"
  message "$errors" | editor
  if [ ! -f "$OUT" ]; then errors="No file was written to $OUT."; continue; fi
  if errors=$(npm run -s validate -- "$OUT" 2>&1); then echo "candidate valid"; break; fi
  echo "$errors" | tail -30
  if [ "$attempt" = 3 ]; then echo "giving up; last valid edition stays live"; exit 1; fi
done

# 9–11: publish (atomic, never overwrites) and commit content only
npm run -s publish-edition -- "$OUT" --commit
npm run -s check-links -- "$DATE" || true

if [ "${MINDRAIL_PUSH:-0}" = "1" ]; then
  git push --quiet
  echo "pushed; Vercel will deploy"
  # 12–13: verify the deployment serves the new edition
  if [ -n "${MINDRAIL_SITE_URL:-}" ]; then
    for i in $(seq 1 30); do
      if curl -fsS "$MINDRAIL_SITE_URL/content/latest.json" | grep -q "\"date\": *\"$DATE\""; then
        echo "verified live at $MINDRAIL_SITE_URL"; exit 0
      fi
      sleep 20
    done
    echo "WARNING: deployment not visible after 10 minutes"; exit 1
  fi
else
  echo "committed locally; set MINDRAIL_PUSH=1 to push and deploy"
fi
