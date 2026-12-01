# Daily Content Pipeline — Orca

## Objective
Generate one high-quality daily edition locally, validate it, commit it, and publish it through Vercel.

## Pipeline stages
1. **Collect:** read configured RSS feeds, trusted engineering blogs, public repositories, and curated source URLs.
2. **Normalize:** extract title, canonical URL, author/publisher when available, publication date, and summary metadata.
3. **Deduplicate:** compare canonical URLs and normalized titles against historical editions.
4. **Score:** rank by freshness, relevance to learning tracks, source quality, depth, and diversity.
5. **Plan:** select a balanced edition with a coherent editorial theme and reasonable total duration.
6. **Research:** inspect primary sources where possible; distinguish source facts from editorial interpretation.
7. **Generate:** produce original explanations, challenge content, diagram specifications, quizzes, and game data.
8. **Validate:** schema, required fields, source URLs, date plausibility, code/test cases, and editorial checklist.
9. **Review:** optionally require human approval for uncertain or high-impact technical claims.
10. **Publish:** write a dated edition file and update the latest-edition manifest.
11. **Commit:** create a Git commit only after all validations pass.
12. **Deploy:** let GitHub integration trigger Vercel.
13. **Verify:** check the deployed edition URL and record the outcome.

## Failure handling
- Never overwrite the last valid edition on generation failure.
- Keep a run log locally.
- Retry transient source failures with bounded retries.
- Mark unavailable sources rather than inventing summaries.
- If content volume is low, publish a smaller edition rather than padding with low-quality items.
- Use an idempotency key based on target publication date.
- Avoid duplicate commits when rerunning the same date.

## Suggested daily edition mix
- 1 concept of the day (5–8 minutes)
- 1 DSA challenge (5–15 minutes)
- 1 system-design exercise (5–12 minutes)
- 2–3 engineering briefs (2–5 minutes each)
- 2–4 Tech Radar items (1–3 minutes each)
- 1–2 mini-games (1–3 minutes each)

The user can choose a 10, 15, or 25-minute session; the edition can contain optional depth beyond the guided session.

## Editorial checklist
- Is the item relevant to at least one learning track?
- Is the original source linked?
- Is the publication date verified or explicitly unknown?
- Is the explanation original rather than copied?
- Are technical claims supported?
- Are examples correct and runnable where applicable?
- Is the difficulty appropriate?
- Does this repeat a recent edition unnecessarily?
- Does the item teach something concrete?
- Is the total edition balanced and achievable?

## Publishing layout
```text
content/
  editions/
    2026/
      12/
        01/
          edition.json
  latest.json
```

`latest.json` should identify the current edition path, publication date, edition number, and schema version.
