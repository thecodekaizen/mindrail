# Architecture (as built)

The original brief is in `product/ARCHITECTURE.md`. This file records what exists and why.

## Boundaries

```
 local machine (Orca / cron)                GitHub            Vercel CDN              each browser
 ─────────────────────────────              ──────            ──────────              ────────────
 collect-sources → AI editor → validate ──► content/ commit ─► static dist/ ──fetch──► edition JSON
                 (candidates.json)  │                           + /content/*            │ zod parse
                                    └─ reject: last valid                               ▼
                                       edition stays live                    trusted React components
                                                                             IndexedDB: prefs, progress
                                                                             Cache Storage: shell, editions
```

- **The edition is data, never code.** `src/lib/schema.ts` (zod) is the only contract. Every block and visualization maps to a predefined component; unknown types fail validation. Edition text is rendered by `components/RichText.tsx`, which outputs React nodes only (no `dangerouslySetInnerHTML`, https-only links).
- **The one exception: DSA code.** `solution.code` is executed only by the *local* validator (Node `vm` with a timeout, `scripts/lib/repo.ts`) to prove the tests agree. The browser executes only the learner's own editor text, in a Web Worker that is terminated after 3 s (`features/dsa/runner.worker.ts`).
- **Shared edition, local personalisation.** One file per day for every reader. `lib/personalize.ts` ranks sections by the learner's interests and goal, and builds the Commute Mode plan in the browser.

## Key invariants

| Invariant | Enforced by |
| --- | --- |
| A malformed edition can't be deployed | `npm run build` runs `validate` first |
| A malformed edition can't replace the live one | `publish-edition` validates before writing; atomic temp+rename; never overwrites without `--force` |
| A bad network copy never blanks the app | `lib/edition.ts`: network → validate → else last valid copy from IndexedDB |
| Re-running a day is safe | `run-daily.sh` exits if the date exists; publishing identical content is a no-op; lock dir prevents concurrent runs |
| XP can't be farmed | `store.markDone`: an item's XP is the max ever earned, not a sum |
| Reference solutions match the tests | `checkDsaSolutions` runs every test against `solution.code` |
| Sync never loses or double-counts data | `mergeDocs` is tested to give the same result in any order; per-device activity counters; compare-and-set relay (`src/test/sync.test.tsx`) |
| The sync server can't read progress | Client-side AES-GCM; the relay stores id → ciphertext only |

## Frontend

- React 19, TypeScript, Vite 8. No router or UI library: `lib/router.tsx` is ~70 lines for a dozen flat routes. Every page except Today is a lazy chunk.
- Visualizations are hand-written SVG (`src/visualizations`, `features/design/ArchitectureDiagram.tsx`) driven by `useStepper` (play/pause/step/speed, arrow keys). PixiJS, D3 and React Flow were deliberately not added; add one only when a visualization actually needs it.
- Styling: one token-driven stylesheet, `styles/app.css`, with light and dark themes. Fonts are self-hosted via @fontsource so they work offline.

## Storage (`lib/db.ts`, `lib/store.tsx`, `lib/model.ts`)

IndexedDB `mindrail` v1 has one object store per collection: `prefs, progress, quiz, attempts, decisions, bookmarks, notes, games, activity, meta, editions`. The whole dataset is small, so it's loaded into React state at startup and written through per record. If IndexedDB is unavailable, data is kept in memory and a banner says so. Backups are versioned JSON (`BackupSchema`, v2 carries per-device activity, tombstones and the prefs timestamp) and validated on import. Importing **merges** with local data through the same `mergeDocs` join as sync, so sending a file between devices in either direction never loses or double-counts anything. v1 files still import. Theme is the only thing kept in localStorage, so it can apply before first paint.

## Sync between devices (`src/lib/sync/`, `api/sync.ts`)

Optional, with no accounts. A device makes a 16-word sync code (128 random bits), shown as a QR code that encodes `/settings#sync=<code>`. The fragment never reaches a server, and the app strips it from the URL.
- **What the relay sees:** HKDF derives a 256-bit relay id and an AES-GCM key from the code, so the relay (`api/sync.ts`, Upstash Redis) only ever sees an opaque id and ciphertext.
- **Writes:** compare-and-set on a version number (a Lua script), with 700 KB max and 120 requests/min per IP; entries expire after a year without writes.
- **Merge (`merge.ts`):** a join that gives the same result in any order, so devices converge whatever order they sync in. Per record type:
  - Progress: done beats started, and the best XP is kept.
  - Quizzes: the first answer counts.
  - Notes, bookmarks and decisions: the latest change wins, and deletions leave a tombstone so they don't come back.
  - Game history: the union of both devices'.
  - Daily activity: a grow-only counter per device, summed for display, so syncing twice never double-counts.
- **When it syncs (`SyncProvider.tsx`):** on open, on tab focus, when back online, 3 s after a change, and every 5 min. Each sync is GET → merge into local → PUT if different; on a 409 it re-reads and retries.
- **If the relay isn't configured or doesn't answer with JSON:** turning sync on rolls back with an explanation.

## Offline (`sw/sw.js`, emitted by the plugin in `vite.config.ts`)

- `/api/*` is never cached.
- On install: precache the shell (hashed JS/CSS, Latin font subsets, index, manifest), then fetch the latest edition and the index.
- Navigations: network with a 3 s timeout, else the cached `index.html`.
- `/content/*`: network-first with a 5 s timeout, else cache. Hashed assets: cache-first.
- Old shell caches are deleted on activate; the content cache persists.

## Pipeline

See `DAILY_GENERATION_PIPELINE.md`.
