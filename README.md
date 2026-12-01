# MINDRAIL

Live: https://mindrail-pi.vercel.app

A free daily technical learning newspaper for your commute. Each edition has an interactive concept explainer, a DSA problem with tests and a step-through visualizer, an explorable system-design lab, engineering briefs, a tech radar and short brain games. No accounts: preferences and progress stay in your browser, with optional end-to-end-encrypted sync between your devices using a 16-word code.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # validates content, typechecks, builds dist/
npm run preview      # serve the production build (service worker on)
bash scripts/t.sh    # tests (quiet)
```

Deploy: import the repo in Vercel. `vercel.json` sets the build, SPA rewrites and cache headers. For device sync, connect an Upstash Redis store to the project (Vercel → Storage); `api/sync.ts` reads `KV_REST_API_URL`/`KV_REST_API_TOKEN`.

## Publish an edition

```bash
npm run collect                                  # fetch real candidate articles
npm run validate -- path/to/candidate.json       # check a draft
npm run publish-edition -- path/to/candidate.json --commit
npm run daily                                    # the whole pipeline (see docs)
```

## Where things are

| | |
| --- | --- |
| `src/lib/schema.ts` | The edition contract (zod) |
| `src/features/*` | Pages: today, commute, reader, dsa, design, gym, radar, library, progress, saved, settings |
| `src/visualizations` | Hash ring, sequence diagram, sliding window, stepper |
| `content/` | Published editions plus `latest.json` / `index.json` |
| `scripts/` | validate, publish, collect, link check, schema export |
| `automation/` | Daily runner, editor prompt, source feeds |
| `sw/sw.js` | Service worker template |
| `docs/` | `ARCHITECTURE`, `CONTENT_SCHEMA`, `DAILY_GENERATION_PIPELINE`, `DESIGN_SYSTEM`; the original product pack is in `docs/product/` |

The name MINDRAIL is a working name; trademark and domain availability haven't been checked.
