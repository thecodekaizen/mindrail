# HANDOFF: MINDRAIL

## State (2026-12-08): live at https://mindrail-pi.vercel.app
- React 19 + TS 7 + Vite 8, static. Edition contract: `src/lib/schema.ts`. Docs: `docs/*.md`.
- Editions published by the Orca "MINDRAIL daily edition" automation (Antigravity, daily 22:00 IST, dated that day; precheck skips if it exists; `automation/ORCA_DAILY.md`). None on 2026-12-04. No. 7 (2026-12-08) was published by hand from the dry run, so the first automated interview-mix edition is 2026-12-09 22:00.
- Interview practice added: section types `drill` (name the pattern; cue + trap), `scenario` (evidence → best next move → principle → debrief), `cards`. Page `/practice/:date/:id`, "Interview reps" on Today, drill items ride in the commute check step, finished items enter the 1/3/7/21 review queue.
- From 2026-12-08 the validator requires a `dsa-patterns` drill (≥ 5 distinct patterns), a scenario and a deck. The brief prints practice coverage (`scripts/practice-coverage.ts`): weekday scenario domain, least-recently-drilled patterns.
- Editor references: `automation/samples/interview-sections.json`, `automation/curriculum/INTERVIEW_PLAYBOOK.md` (Antigravity research, cited).
- Build handoff pack (2026-12): `docs/handoff-2026-12/`; audit and the 5 accepted decisions in `docs/BUILD_AUDIT.md`. Sprint 1 slice 1 done (uncommitted): concept graph `content/curriculum/concepts.json` (58 concepts, 5 tracks, 1 path) + `legacy-map.json`, contract `src/lib/curriculum.ts`, optional `conceptIds`/`objectiveIds`/`buildsOn` in the schema. From 2026-12-10 (`CURRICULUM_FROM`) the validator requires them; the brief prints concepts ready next/stale.
- **Rebuild mode from 2026-12-10** (Phase 0; No. 10 was replaced by hand with a rebuild edition, after a planning chat with GPT, "Design Progressive Learning Plan"): senior-level editions were unreadable for the reader. The validator (`rebuildChecks` in `scripts/lib/repo.ts`) now enforces concept difficulty ≤ 2, a `terms` block opening the concept, drills of 5–6 items with ≥ 3 on-level patterns, ≤ 1 brief, ≤ 1 game, radar Sundays only, and an optional scenario. The brief restarts "ready next" from the cut-over. Weekly spine: Sat no-AI coding session, Sun blank-page design + weekly review (prompt "Rebuild mode"). 85 tests pass.
- Next: Phase 1 (re-level the graph into 6 levels, add missing L1 basics, vocabulary registry), then Phase 2 (multi-level item bank + on-device per-domain levels, built on slice 2–3 evidence store; promote at ≥ 80% first-try over the last 10, ≥ 70% delayed recall, ≤ 30% hinted, across 3 days).

## Not yet done
- Sync relay needs storage: Vercel → Storage → Upstash Redis → connect to `mindrail`, then redeploy.
- Commits are SSH-signed. Scheduled runs need a signing agent that doesn't prompt.
- Not checked yet: Safari/iOS. Live site checked in Chrome on 2026-12-08 (browser work stays with Claude, not Antigravity).
- Stale devices: fixed in SW (no content timeout) and app (refetch on resume, reload on new worker). Open: hide DSA pattern chips until a guess; a Reps tab in the phone bar.

## Decisions
- Sync: no accounts. A 16-word code with an E2E-encrypted blob on Upstash; the merge is a join.
- Calm gamification (no streaks). Drill timing is shown as information, never as a countdown.
- Practice answers stay local (quiz store, `<sectionId>--<partId>`); coverage is computed from published content only.
- Pattern ids are a closed list (`src/lib/patterns.ts`) so coverage is countable; other domains use free ids.
- Custom SVG instead of chart libraries. Textarea editor instead of CodeMirror.

## Next bounded challenge (user)
Weak patterns: a pure `weakPatterns(data, editions)` that joins local drill answers (`quiz["<date>/<sectionId>--<itemId>"]`) to each item's `pattern`, returns accuracy per pattern (min 3 attempts), and powers "Your weakest patterns" on Progress. Tests: a pattern with 1/4 right ranks above 3/3; unknown sections are ignored.
