# HANDOFF: MINDRAIL

## State (2026-12-01): live at https://mindrail-pi.vercel.app (commit 14583f8)
- React 19 + TS 7 + Vite 8, static. Edition contract: `src/lib/schema.ts`. Docs: `docs/*.md`.
- Sample edition No. 1 (hashing theme) is complete. 39 tests pass; typecheck, validate and build are clean.
- Browser QA on the production build:
  - Onboarding, Today, the DSA runner (1/8, then 8/8), the visualizer ("abba" stale case) and the lab (trace, failure, decisions) all work.
  - The hash ring works, and all 17 routes have no overflow at 500px.
  - An offline deep-link reload works. Commute Mode (5 steps), all 4 games and dark mode checked too.
- Pipeline dry run in a scratch copy: happy path, idempotent re-run and broken-candidate give-up all pass.

## Not yet done
- Sync relay needs storage: Vercel → Storage → Upstash Redis → connect to `mindrail` (sets `KV_REST_API_URL/TOKEN`), then redeploy. Until then Settings says sync isn't available.
- Orca automation `3c418704` (Antigravity, 05:30 IST, follows `automation/ORCA_DAILY.md`) has never produced a real edition; first scheduled run is 2026-12-02. Vercel auto-deploys `main`; the `*-vishnu-sharmas-projects-*` URLs are behind Vercel Authentication.
- Commits are SSH-signed. Scheduled runs need a signing agent that doesn't prompt; `publish-edition` times out after 2 minutes otherwise.
- Not checked yet: Safari/iOS.

## Decisions
- Sync: no accounts. A 16-word code with an E2E-encrypted blob on Upstash; the merge is a join, and activity is counted per device.
- Calm gamification (no streaks), per DESIGN.md. Radar sample items are "Classic", with `publishedAt: null`.
- Custom SVG instead of PixiJS, D3 or React Flow. Textarea editor instead of CodeMirror.
- The Karger paper is linked via doi.org. ACM blocks bots (403), so link checks report it as WARN.

## Next bounded challenge (user)
Spaced-review scheduler: a pure `dueForReview(data, today)` in `src/lib/review.ts`, with tests pinning the intervals (1/3/7/21 days, reset on a wrong recall).
