# MINDRAIL

**A free daily technical newspaper for your commute.** Each morning a new edition has:
- one concept you can play with
- one coding problem with real tests
- one system design you can explore
- a few engineering briefs, a tech radar and short brain games

No accounts, no ads, no tracking. Your progress stays in your browser.

**Try it:** https://mindrail-pi.vercel.app · **Make your own:** [docs/MAKE_YOUR_OWN.md](docs/MAKE_YOUR_OWN.md)

![Today's edition on desktop](docs/screenshots/today-desktop.png)

<p>
  <img src="docs/screenshots/today-phone-dark.png" width="32%" alt="Today's edition on a phone, dark theme" />
  <img src="docs/screenshots/commute-phone.png" width="32%" alt="Commute Mode, step 2: an interactive hash ring" />
  <img src="docs/screenshots/brain-gym-phone.png" width="32%" alt="Brain Gym: Complexity Race" />
</p>

## Why

Commutes and short breaks add up to hours a week. MINDRAIL turns them into steady, compounding practice instead of scrolling. Each edition has one theme, and each piece is short enough to finish on a train. Everything is something you *do*, not just read: drag, step through, run tests, make design decisions, answer recall questions.

## How to use it

1. **Open the site** (or install it: browser menu → *Add to Home Screen*). It works offline once loaded.
2. **Pick your topics** on the welcome screen or in **Settings**: DSA, system design, distributed systems, AI infrastructure, data engineering and more. Matching items are marked *For you*. Your name is optional and never leaves your browser.
3. **Tap _Start commute_.** It's a guided 10, 15 or 25-minute session with five steps: concept → interactive → challenge → recall → recap. Leave any time; your place is saved.
4. **Or browse freely:**

   | Page | What you do there |
   | --- | --- |
   | **Today's Edition** | The day's theme and everything in it |
   | **DSA Practice** | Write JavaScript in the browser, run the tests, then step through the reference solution |
   | **System Design** | Requirements, an architecture you can trace request by request, failure scenarios, and decisions to make |
   | **Brain Gym** | Complexity Race, Binary Sprint, Memory Grid and Pattern Lock |
   | **Tech Radar** | Recent engineering news with real, linked sources |
   | **Library** | Every past edition |
   | **My Progress** | Days learned, recall accuracy and topic mastery: rates, not streaks |
   | **Bookmarks & Notes** | Things you saved, with your own notes |

5. **Keep your phone and laptop in step** (optional): **Settings → Sync between devices** shows a QR code, or a 16-word code to type in. Data is encrypted on your device before it leaves, so the server can't read it. Or use **Settings → Export** and import the file on the other device; importing merges, it never overwrites.

| Interactive concept | Coding problem |
| --- | --- |
| ![Hash ring: adding a server moves only a few keys](docs/screenshots/hash-ring.png) | ![DSA challenge with in-browser tests](docs/screenshots/dsa-challenge.png) |
| **System design lab** | **Progress** |
| ![Tracing a request through a URL shortener](docs/screenshots/system-design-lab.png) | ![Progress page on a fresh browser](docs/screenshots/progress.png) |

## How it works

```mermaid
flowchart LR
  A[Real sources<br/>RSS, papers, docs] -->|npm run collect| B[AI editor<br/>writes a draft edition]
  B -->|npm run validate| C{Schema + tests +<br/>link checks pass?}
  C -->|no| B
  C -->|yes| D[Commit to GitHub]
  D --> E[Vercel deploys<br/>static site]
  E --> F[Your browser<br/>progress in IndexedDB]
  F <-->|optional, encrypted| G[(Sync relay<br/>sees only ciphertext)]
```

- **Content is data, not code.** Each edition is one JSON file in `content/editions/YYYY/MM/DD/`, checked against a strict schema (`src/lib/schema.ts`). The validator rejects anything off: unknown fields or tags, DSA tests that disagree with the reference solution, future-dated sources, briefs without a source.
- **A daily job writes the edition.** `automation/run-daily.sh` collects candidate articles, has an AI agent write the draft (Claude Code, Antigravity, or any command you choose), validates it, commits and pushes. If a step fails, nothing is published and yesterday's edition stays up.
- **The site is fully static.** There's no backend and no database. The only server code is the optional sync relay (`api/sync.ts`), which stores encrypted blobs.
- **It's private by design.** Your name, progress, notes and bookmarks live only in your browser. Published editions never contain anything about you.

## Make your own

Fork it, choose your topics, plug in your own AI agent, and get your own daily newspaper. It runs on free tiers. The step-by-step guide is **[docs/MAKE_YOUR_OWN.md](docs/MAKE_YOUR_OWN.md)**.

## Develop

```bash
npm install
npm run dev            # http://localhost:5173
bash scripts/t.sh      # tests (quiet)
npm run build          # validate content + typecheck + build dist/
npm run preview        # production build with the service worker
npm run screenshots    # regenerate docs/screenshots from a fresh profile
```

| Where | What |
| --- | --- |
| `src/lib/schema.ts` | The edition contract (zod) |
| `src/lib/topics.ts` | The topic list editions are tagged with |
| `src/features/*` | Pages: today, commute, reader, dsa, design, gym, radar, library, progress, saved, settings |
| `src/visualizations` | Hash ring, sequence diagram, sliding window, stepper |
| `src/lib/sync` | Encrypted device sync (codes, crypto, merge) |
| `content/` | Published editions plus `latest.json` / `index.json` |
| `scripts/` | validate, publish, collect, link check, schema export, screenshots |
| `automation/` | Daily runner, editor prompt, source feeds |
| `docs/` | `ARCHITECTURE`, `CONTENT_SCHEMA`, `DAILY_GENERATION_PIPELINE`, `DESIGN_SYSTEM`, audits |

Contributions are welcome: new visualizations, games, topics, bug fixes. Open an issue first for anything big.

## License

[MIT](LICENSE). Use it, fork it, make it yours. MINDRAIL is a working name; trademark availability hasn't been checked.
