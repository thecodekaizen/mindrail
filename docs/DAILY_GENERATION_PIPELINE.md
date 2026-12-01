# Daily generation pipeline

One command, `automation/run-daily.sh [YYYY-MM-DD]` (or `npm run daily`), runs the whole pipeline. Each stage lives in its own script, so you can run any stage by hand.

| # | Stage | Where | Output / guarantee |
| - | --- | --- | --- |
| 0 | Guard | `run-daily.sh` | Exits 0 if the date is already published; a lock dir stops concurrent runs |
| 1–3 | Collect, normalise, dedupe | `npm run collect` | `automation/.runs/<date>/candidates.json`: real URLs, dates or `null`, tracking params stripped, URLs already used by past editions removed, failing feeds listed (never summarised) |
| 4 | Context | `npm run schema` | `content/schemas/edition.schema.json`, generated from zod |
| 5–7 | Generate | Claude Code headless (`claude -p`) with `automation/DAILY_EDITOR_PROMPT.md` | `automation/.runs/<date>/edition.json` |
| 8 | Validate | `npm run validate -- <file>` | Schema, references, DSA solution vs tests, sources, editorial checks. On failure the errors go back to the editor, up to 3 attempts |
| 9–11 | Publish, commit | `npm run publish-edition -- <file> --commit` | Atomic write; refreshes `content/latest.json` and `content/editions/index.json`; commits `content/` only (2-minute timeout) |
| 12 | Link check | `npm run check-links -- <date>` | ok / WARN (site blocks bots) / FAIL. Reports only |
| 13 | Deploy, verify | `MINDRAIL_PUSH=1` and `MINDRAIL_SITE_URL=…` | `git push`; Vercel builds (the build re-validates); polls `/content/latest.json` for up to 10 min |

Every run logs to `automation/.runs/<date>/run.log` (git-ignored).

## Scheduling (live)

Orca automation **"MINDRAIL daily edition"** (`3c418704-75db-4412-9fa5-313727f1c8dc`):
- **Agent:** Antigravity.
- **Schedule:** daily at 05:30 Asia/Kolkata.
- **Where it runs:** the existing `main` checkout, so the content commit lands on `main` and Vercel deploys it.
- **Precheck:** the run is skipped (`skipped_precheck`) when today's edition file already exists.
- **Prompt:** "follow `automation/ORCA_DAILY.md`". The steps live in the repo, so they are versioned.

The agent is the editor. It runs `automation/run-daily.sh prepare`, writes the edition, then runs `automation/run-daily.sh finish`:
- Exit 2 means invalid: it fixes the errors and tries again, at most 3 attempts.
- `prepare` exits 3 when there is nothing to do.

To manage it:

```
orca automations show 3c418704-75db-4412-9fa5-313727f1c8dc
orca automations run  3c418704-75db-4412-9fa5-313727f1c8dc   # run now (bypasses the precheck)
orca automations runs --id 3c418704-75db-4412-9fa5-313727f1c8dc --json
```

Without Orca, `automation/run-daily.sh` (full mode) does the same with `claude -p` as the editor, for example from cron.

**Commit signing:** commits are SSH-signed. The key must be in the agent, or in the Keychain via `ssh-add --apple-use-keychain`, so the 05:30 run can sign without a prompt. Otherwise `publish-edition` times out after 2 minutes and leaves the edition on disk.

## Swapping the editor

Set `MINDRAIL_EDITOR_CMD` to any command that reads the prompt on stdin and writes the file named in it (e.g. a Gemini CLI wrapper). The validator, not the model, decides what ships.

## Verified (2026-12-01, in a scratch copy of the repo)

- Collector: 16/16 feeds parsed, 124 new candidates.
- Happy path with a stub editor: published No. 2, committed, links checked; re-running was a no-op.
- Broken candidate: 3 attempts, then "giving up; last valid edition stays live", and `latest.json` was unchanged.
- Push to Vercel: commit 14583f8 deployed to https://mindrail-pi.vercel.app.
- **Not yet run:** a real `claude -p` generation.
