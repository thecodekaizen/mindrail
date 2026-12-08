# BUILD AUDIT — Sprint 0 (2026-12-08)

Audit of the live Mindrail repo against the "Mindrail Build Handoff" pack (15 docs + `edition.schema.json`, received 2026-12-08). No product code changed in this sprint.

## 1. Baseline (run 2026-12-08, `main` = `origin/main` @ 9bf1ac1)

| Check | Result |
| --- | --- |
| `npm test` (vitest) | 9 files, **67/67 pass** |
| `npm run typecheck` (tsc -b, TS 7) | **pass** |
| `npm run validate` (zod + DSA solution execution) | **7 editions valid** |
| `vite build` | **pass**; main chunk 394 kB (121 kB gzip), routes lazy-loaded |
| Lint | **not configured** (no script, no linter installed) |
| Browser / mobile / keyboard | **not re-checked in this audit.** Last check: Chrome, 2026-12-08 (HANDOFF). Safari/iOS never checked. |

## 2. Current architecture (as built)

- **Stack:** React 19 + TypeScript 7 + Vite 8, static SPA, own tiny router (`src/lib/router.tsx`), zod 4. No CSS framework: tokens in `src/styles/app.css`, rules in `docs/DESIGN_SYSTEM.md` (Fraunces / Inter / JetBrains Mono, editorial newspaper look).
- **Deploy:** GitHub → Vercel (`vercel.json`, `npm run build` = validate + tsc + vite). Service worker `sw/sw.js` caches the shell and editions.
- **Content:** one shared edition per day, `content/editions/YYYY/MM/DD/edition.json`, plus `index.json` and `latest.json`. Contract is `src/lib/schema.ts` (`schemaVersion: "1"`). JSON Schema exported to `content/schemas/`. Section types: `concept`, `brief`, `dsa`, `system-design`, `tech-radar`, `game`, `drill`, `scenario`, `cards`. Every section has `id`, `estimatedMinutes`, `difficulty`, `tags`, `learningObjectives` (free strings), `sources`.
- **Pipeline:** an Orca automation runs Antigravity daily at 22:00 IST: `collect-sources` → editor (`automation/DAILY_EDITOR_PROMPT.md`) → `validate` (DSA solutions are executed in Node `vm`) → `publish-edition` → signed commit → Vercel. A failed edition is rejected and the last valid one stays live.
- **Learner state:** IndexedDB (`src/lib/db.ts`, DB v2, memory fallback that is reported in the UI). Collections: prefs, progress, quiz, attempts (DSA code), decisions, bookmarks, notes, games, activity, reviews, meta, editions. Store in `src/lib/store.tsx`. Prefs parsed with zod; backup export/import (`mindrail-backup` v2).
- **Optional sync:** `api/sync.ts` (Vercel function) plus a 16-word code and an E2E-encrypted blob on Upstash. No accounts. Not yet working: storage isn't connected.
- **Routes:** `/` Today, `/read/:date/:id`, `/dsa` + challenge, `/design` + lab, `/gym` + games, `/practice/:date/:id` (drill / scenario / cards), `/radar`, `/library`, `/progress`, `/saved`, `/settings`, `/commute`.

## 3. What already exists (reuse, don't rebuild)

| Handoff requirement | Existing implementation |
| --- | --- |
| Local-first, no account, no backend for core | Yes: IndexedDB, static content, sync opt-in |
| Structured, versioned, validated editions; build fails on bad content | Yes: zod contract, `validate` runs in build, rejected editions never go live |
| Editions immutable once published | Yes by convention (dated files); no correction-versioning field |
| Edition renderer in the editorial style | Yes: Today, Reader, typed block components, RichText without `innerHTML` |
| Retrieval / recall | Quizzes in articles; `cards` (front/back flip); `drill` (name the pattern, cue + trap) |
| Spaced review queue | Yes: `src/lib/review.ts`, 1→3→7→21 days, wrong answer resets; `ReviewQueue` on Today |
| Interleaving | Partly: drills mix ≥ 5 distinct DSA patterns; the brief prints least-recently-drilled patterns |
| Code practice with real execution | Yes: DSA challenge, Web Worker runner (3 s kill), visible tests, staged hints, solution reveal |
| Visualisation / step-through | Sliding window, hash ring, sequence diagram, `StepControls` (keyboard-driven) |
| Architecture practice | System Design Lab: nodes/flows/failures, decision points, capacity maths |
| Debugging / trade-off / FDE scenarios | `scenario` (evidence → best next move, verdicts best / reasonable / premature / wrong, debrief) |
| Session length choice | Prefs 10 / 15 / 25 min; Commute Mode builds a plan from the edition |
| Export / import | Yes (backup v2, zod-validated) |
| Accessibility basics | Skip links, aria labels, focus handling, bottom nav, dark theme |
| No streaks | Locked decision: calm gamification, timing shown as information only |

## 4. Gaps relative to the handoff

| # | Gap | Severity |
| --- | --- | --- |
| G1 | **No concept graph.** Topics are free `tags`, and `learningObjectives` are free strings. No stable concept IDs, prerequisites, acyclicity check, or role-path mapping. Editions don't reference earlier concepts (0 prerequisite or "builds on" links across all 7 editions). | P0, core |
| G2 | **Evidence is per section, not per concept or objective.** `quiz` stores only the last choice per item; there's no append-only attempt log, so history is overwritten and mastery can't be recomputed. | P0 |
| G3 | **No confidence capture** anywhere, so no calibration. | P0/P1 |
| G4 | **Progress is XP-based.** `masteryBand(xp)` maps to Introduced / Familiar / Practised / Fluent, and milestones count activity. Conflicts with guardrail 6 ("no XP as competence proxy"). No difference between "not assessed" and "weak". | P0 |
| G5 | **Review is per section, not per concept**, with no same-session step. Intervals are 1/3/7/21 against the brief's same-session/1/3/7/14 (the brief says these are tunable defaults). Every item uses binary correct/incorrect; no confidence or hint input. | P1 |
| G6 | **No memory warm-up module.** The review queue lists due items but doesn't open with prompt-first recall at the top of the edition. | P0 |
| G7 | **No diagnostic or placement**, and no target-role selection (prefs `goal` is interviews / sharp / fitness / mixed). | P0 (MVP list) |
| G8 | **No cumulative weekly assessment.** | P0 |
| G9 | **No explain-it activity** (free text plus a rubric and self-check). | P1 |
| G10 | **The State schema has no version.** DB v2 upgrades add stores, but there's no data-shape version or migration step. Corrupt prefs fall back through `safeParse`; other collections aren't validated on load. | P1 |
| G11 | **Lint isn't configured.** | P1, cheap |
| G12 | **Out-of-scope surface:** `goal: 'fitness'`, the `mental-fitness` track, Brain Gym `memory-grid` / `pattern-lock` (generic cognitive games), Tech Radar (news). The brief rules out fitness, lifestyle and news-aggregator positioning. | Decision needed |

## 5. Conflicts between the brief and existing decisions

**Accepted by the owner on 2026-12-08: all five proposals below, as written.** The pack is kept in `docs/handoff-2026-12/`.

1. **Session length.** The PRD is a 10–25 minute commute ritual. The brief asks for 20–30 / 45–60 / 75–90. *Proposal:* keep 10/15/25 as Short and add 45 and 75 as Standard and Deep. Commute Mode stays the Short path.
2. **Edition schema shape.** The pack ships a new snake_case `activities[]` JSON Schema. The live contract is camelCase `sections[]`, and nightly automation depends on it. *Proposal:* treat the pack schema as the logical model only. Extend `schema.ts` additively (optional `conceptIds` / `objectiveIds` on `sectionBase`, plus an `activityId` per scored item), required from a cutover date the way drills were. No rewrite and no breaking change for the 22:00 run.
3. **XP and milestones.** *Proposal:* stop showing XP as progress. Progress becomes per-concept evidence states (`unseen` … `needs_review`), and XP stays only as an internal activity counter, or is removed.
4. **Fitness, games and radar (G12).** *Proposal:* drop `fitness` from goals and the `mental-fitness` track from new editions. Keep `complexity-race` and `binary-sprint` (CS objectives) and retire `memory-grid` / `pattern-lock` from navigation. Move Radar to "Library → Briefs" or keep it as an optional read.
5. **Cloud sync.** The brief defers it to P2. It already exists, is opt-in and E2E-encrypted. *Proposal:* keep the code but drop the Upstash setup from the priority list.

## 6. Risks and constraints

- **Nightly automation is a live consumer of the schema.** Every contract change must be additive, and `DAILY_EDITOR_PROMPT.md`, `automation/samples/` and `validate` must change in the same commit, or the 22:00 run is rejected (the site stays up, but no edition ships).
- **Sync merge must know about every new collection** (`src/lib/sync/merge.ts` is a join). A new `evidence` store needs a merge rule (append-only: union by id) and a backup version bump (v3) with v2 import kept.
- **Old editions stay immutable.** Concept refs for editions 1–7 go in a side mapping (`content/curriculum/legacy-map.json`), not by rewriting published files.
- **Answer keys are client-visible** (static app). Practice only, never presented as proctored, as the brief acknowledges.
- **Commits are SSH-signed.** Scheduled runs need a non-prompting signing agent (open item).
- **Not verified:** Safari/iOS, a screen-reader pass, reduced motion on every visualisation.

## 7. Proposed minimal sequence (vertical slices)

**Sprint 1: learning foundation** (each slice ships green on its own)

1. **Curriculum graph.** `content/curriculum/concepts.json` (common core and the Applied AI / FDE / backend slice: about 40 concepts, stable IDs, prerequisites, objectives, interview and production relevance) plus `paths.json`. Validator: unique IDs, references resolve, the graph is acyclic, section `conceptIds` resolve. Runs in `npm run validate`.
2. **Schema link (additive).** Optional `conceptIds` / `objectiveIds` on sections, plus `buildsOn` (prior concept IDs) on the edition, required for editions dated after the cutover. Update the editor prompt and the samples. Add a legacy map for editions 1–7.
3. **Evidence log.** New IDB store `evidence` (append-only: `id, activityKey, conceptIds, objectiveIds, kind, correct|score, confidence?, hintLevel, at`), with DB v3, a merge rule, backup v3 and v2 import kept. Existing writers (quiz, drill, scenario, cards, DSA) also append evidence; current stores stay as they are.
4. **Confidence before reveal** on drills and quizzes (sure / think so / guessing), stored separately from correctness.
5. **Mastery projection.** A pure `projectMastery(evidence, concepts)` → states per concept and dimension, rules documented (for example, `proficient` needs ≥ 3 independent correct answers across ≥ 2 activity kinds over ≥ 2 days). **`weakPatterns()` (your open challenge) is the first instance of this projection**, so build it here.
6. **Today warm-up.** 3–5 prompt-first recall items from due concepts at the top of Today, wired to the existing review scheduler.
7. **Progress by concept.** Replace `masteryBand`, show "not assessed" apart from "weak", and link concepts to the roadmap.

**Sprint 2:** explain-it with rubric self-check, the weekly cumulative assessment (samples the week's concepts and their prerequisites), placement diagnostic plus role choice, and lint.
**Sprint 3:** concept-level review (same session plus 1/3/7/14, adjusted by confidence and hints), remediation path, and a Roadmap view.
**Sprint 4:** Applied AI / FDE depth and interview simulation.

## 8. Files likely to change (Sprint 1)

- New: `content/curriculum/{concepts,paths,legacy-map}.json`, `src/lib/curriculum.ts`, `src/lib/evidence.ts`, `src/lib/mastery.ts`, tests for each.
- Changed: `src/lib/schema.ts`, `scripts/validate-edition.ts`, `src/lib/{model,db,store}.tsx?`, `src/lib/sync/merge.ts`, `src/lib/review.ts`, `src/components/{Quiz,ReviewQueue}.tsx`, `src/features/practice/PracticePage.tsx`, `src/features/today/TodayPage.tsx`, `src/features/progress/{ProgressPage.tsx,stats.ts}`, `automation/DAILY_EDITOR_PROMPT.md`, `automation/samples/*`, `docs/{ARCHITECTURE,CONTENT_SCHEMA}.md`.
- Untouched: stack, router, design system, deploy, DSA runner, visualisations, System Design Lab.

## 9. Acceptance checklist status (docs/13), baseline

Already met: builds before changes, routes inventoried, no framework migration, edition validation in build, activities have instructions/feedback, refresh keeps progress, export/import, colour isn't the only signal (verdict labels), hints are progressive (DSA).
Not met: stable concept IDs, graph, acyclicity, role path, confidence, "not assessed" vs "weak", one correct answer can't mark proficient (XP bands make it moot today), cumulative assessment, lint, state-schema versioning.
Not verified: no console errors, narrow mobile, reduced motion, screen reader.
