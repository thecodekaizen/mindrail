# Make your own MINDRAIL

You can use the public site as it is. Running your own copy gets you **your own daily edition**, written around the topics and career direction you care about. It takes about 30 minutes, and hosting fits in free tiers. The AI that writes the editions uses whichever agent you already have, so any cost is that agent's usage.

## 1. Fork and deploy (10 min)

1. Fork this repo on GitHub.
2. Go to [vercel.com/new](https://vercel.com/new), import your fork, and click **Deploy**. `vercel.json` already sets the build, so you don't need to configure anything.
3. Note your site's address (for example `https://my-mindrail.vercel.app`) and replace `mindrail-pi.vercel.app` with it in:
   - `index.html` (the `og:image` link preview)
   - `automation/ORCA_DAILY.md` (only if you use Orca, see step 3)

Your site now serves the sample edition. Every push to `main` redeploys it.

Running locally needs Node 22 or newer:

```bash
git clone https://github.com/<you>/mindrail && cd mindrail
npm install
npm run dev        # http://localhost:5173
```

## 2. Make it yours

| What | Where | Example |
| --- | --- | --- |
| **Topics** editions can cover | `src/lib/topics.ts` | Add a group like `mobile` or `security-research`. Ids are what editions are tagged with; the validator rejects tags that aren't listed. |
| **What the editor writes** | `automation/DAILY_EDITOR_PROMPT.md` | Describe your goal ("I'm moving from backend to AI infrastructure"), which topics to favour, and how hard to go. The editor reads this every day. |
| **Where news comes from** | `automation/sources.json` | RSS/Atom feeds and the topics each covers. |
| **Look and feel** | `src/styles/app.css`, `docs/DESIGN_SYSTEM.md` | Colours, fonts, spacing. |

Keep the rules in the editor prompt about real sources and no made-up facts. The validator checks the structure, but only the prompt keeps the editor honest about content.

## 3. Get a new edition every day

One command does it all:
1. collects candidate articles
2. asks an AI agent to write the edition
3. validates it (schema, DSA tests against the reference solution, sources, tags), retrying with the errors if it fails
4. commits it

```bash
npm run daily                                  # today's edition, committed locally
MINDRAIL_PUSH=1 npm run daily                  # …and push, so Vercel publishes it
MINDRAIL_PUSH=1 MINDRAIL_SITE_URL=https://my-mindrail.vercel.app npm run daily   # …and wait until it's live
```

**Which AI writes it:**
- By default: [Claude Code](https://claude.com/claude-code) (`claude -p`).
- Any other agent: set `MINDRAIL_EDITOR_CMD` to a command that reads the brief on stdin and writes the JSON file named in it as `OUTPUT=`.
- Agents that run their own steps (Antigravity, Codex, an Orca automation): use the two-step mode in `automation/ORCA_DAILY.md`. `run-daily.sh prepare` prints the brief, the agent writes the file, then `run-daily.sh finish` validates and publishes.

**Running it every morning:** use anything that runs a command on a schedule, such as cron, launchd, a GitHub Action with your agent's API key, or an Orca automation. It's safe to run twice: if today's edition already exists, it stops. If anything fails, nothing is published and yesterday's edition stays up.

Details: `docs/DAILY_GENERATION_PIPELINE.md`.

## 4. Optional: sync between your devices

Progress lives in each browser. To keep a phone and a laptop in step:
1. In Vercel, open your project, go to **Storage**, and connect an **Upstash Redis** database (the free plan is plenty). That's all; `api/sync.ts` reads the environment variables Vercel adds.
2. Redeploy. Then in the app, open **Settings → Sync between devices → Turn on sync** and scan the QR code with your other device.

The server only ever stores encrypted data; the key is the 16-word code, which never leaves your devices. Without this step, sync stays off and **Settings → Export / Import** still works (importing merges, never overwrites).

## 5. Share what you build

Built a new visualization, game or topic pack? Open a pull request or an issue here. Improvements that help everyone's copy are very welcome.
