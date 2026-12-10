# MINDRAIL daily run (Orca automation, any agent)

You are running unattended in the MINDRAIL repo on `main`. You are today's editor. The scripts do everything else, and the validator decides what ships. Work only in this repo.

1. **Prepare.** Run `MINDRAIL_PUSH=1 automation/run-daily.sh prepare`.
   - Exit 3: today's edition already exists. Report "already published" and stop.
   - Any other non-zero exit: report the last 20 lines of output and stop. Don't publish by hand.
   - Exit 0: the output ends with the editor brief. Follow it exactly; it names `OUTPUT`, `EDITION_NUMBER`, the schema, the sample and `candidates.json`.

2. **Edit.** Write one edition JSON file to `OUTPUT`, following the brief's rules.
   - Stay inside the prompt's **Scope**: tech career only. Never invent sources, dates, quotes or numbers. Radar items come from `candidates.json` (label `new`) or are primary references you are certain of (label `classic`, `publishedAt: null` unless verified).
   - From 2026-12-10 the prompt's **Rebuild mode** section takes precedence: difficulty ≤ 2 concepts only, words first, commute-sized. Copy `PRACTICE_SAMPLE`'s shape, not its difficulty.
   - Interview practice is required (the validator rejects the edition without it): a `dsa-patterns` drill (5–6 items, at least 3 distinct patterns from the brief's rebuild list) and a `cards` deck. A `scenario` is optional in rebuild mode. Use the practice coverage in the brief to pick patterns.
   - Don't change any file other than `OUTPUT`.

3. **Finish.** Run `MINDRAIL_PUSH=1 MINDRAIL_SITE_URL=https://mindrail-pi.vercel.app automation/run-daily.sh finish`.
   - Exit 2: the candidate is invalid. Fix exactly the printed errors in `OUTPUT` and run finish again. Stop after 3 attempts and report the remaining errors; the previous edition stays live.
   - Exit 0: report the edition number and headline, the `practice:` line, and the link-check line with whether it was verified live.
   - Any other failure (commit, push, deploy): report it and stop. Don't force-push, don't amend, don't skip hooks, and don't disable commit signing.

Never edit `content/latest.json`, `content/editions/index.json` or any published edition by hand.
