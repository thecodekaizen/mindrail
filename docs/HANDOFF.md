# HANDOFF: MINDRAIL

## State (2026-12-08): live at https://mindrail-pi.vercel.app
- React 19 + TS 7 + Vite 8, static. Edition contract: `src/lib/schema.ts`. Docs: `docs/*.md`.
- Editions 1–6 published by the Orca/Antigravity run (05:30 IST, `automation/ORCA_DAILY.md`); none on 2026-12-04.
- Interview practice added: section types `drill` (name the pattern; cue + trap), `scenario` (evidence → best next move → principle → debrief), `cards`. Page `/practice/:date/:id`, "Interview reps" on Today, drill items ride in the commute check step, finished items enter the 1/3/7/21 review queue.
- From 2026-12-08 the validator requires a `dsa-patterns` drill (≥ 5 distinct patterns), a scenario and a deck. The brief prints practice coverage (`scripts/practice-coverage.ts`): weekday scenario domain, least-recently-drilled patterns.
- Editor references: `automation/samples/interview-sections.json`, `automation/curriculum/INTERVIEW_PLAYBOOK.md` (Antigravity research, cited).
- 67 tests pass; typecheck, validate and build are clean.

## Not yet done
- Sync relay needs storage: Vercel → Storage → Upstash Redis → connect to `mindrail`, then redeploy.
- Commits are SSH-signed. Scheduled runs need a signing agent that doesn't prompt.
- Not checked yet: Safari/iOS. The Antigravity browser audit of the live site failed (shell denied); redo it.

## Decisions
- Sync: no accounts. A 16-word code with an E2E-encrypted blob on Upstash; the merge is a join.
- Calm gamification (no streaks). Drill timing is shown as information, never as a countdown.
- Practice answers stay local (quiz store, `<sectionId>--<partId>`); coverage is computed from published content only.
- Pattern ids are a closed list (`src/lib/patterns.ts`) so coverage is countable; other domains use free ids.
- Custom SVG instead of chart libraries. Textarea editor instead of CodeMirror.

## Next bounded challenge (user)
Weak patterns: a pure `weakPatterns(data, editions)` that joins local drill answers (`quiz["<date>/<sectionId>--<itemId>"]`) to each item's `pattern`, returns accuracy per pattern (min 3 attempts), and powers "Your weakest patterns" on Progress. Tests: a pattern with 1/4 right ranks above 3/3; unknown sections are ignored.
