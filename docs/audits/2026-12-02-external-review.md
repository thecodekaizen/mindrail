# External review triage (2026-12-02)

Two pasted reviews (desktop and mobile) were checked against the code and the live site before anything was changed.

## Claims checked

| Claim | Verdict | Evidence |
| --- | --- | --- |
| "Good morning, Vishnu" is baked into the public site | **Not true** | `grep -ri vishnu` over `src content api public dist` and the live HTML: 0 matches. The name comes from `prefs.name` in the reviewer's own browser (IndexedDB). The edition JSON has no user fields; the schema is `.strict()`. |
| GitHub shows only 1 commit and a README | **Out of date** | `gh api repos/thecodekaizen/mindrail/commits` returns 6 commits; the full tree (src, api, automation, content, docs) is on `main`. |
| Visualizations may be decorative | **Not true** | Hash ring (add/remove server, keys moved vs mod N), sliding window stepper, lab flow tracer and failure scenarios, TCP sequence stepper, and 4 games were all played in Chrome on 2026-12-01. |
| Yesterday's edition is labelled "Today's Edition" | **True, fixed** | The H1 now says "Latest edition" unless `edition.date === localDay()`; the dek says "Published <date>. Today's edition isn't out yet." At 00:21 IST the 05:30 run hadn't happened yet, so falling back was correct; only the label was wrong. |
| Freshness banner takes too much space on phones | **True, fixed** | The 96px banner became one line in the masthead dek. The banner remains only for "showing the copy saved on this device". |
| Commute button below the fold / under the bottom bar | **True, fixed** | See measurements below. |
| No social metadata; crawlers see a JS shell | **True, fixed** | Open Graph and Twitter tags, plus a descriptive `<noscript>` linking `/content/latest.json`. |
| Quick vs deep sessions | **Added** | Quick 10 / 15 / Deep 25 buttons on the commute card (44px, `aria-pressed`), backed by the existing `prefs.minutes` and `buildCommutePlan`. |

## Mobile measurements (production build, iframe at exact viewport)

| Viewport | Start-commute button before | After | Horizontal overflow before → after |
| --- | --- | --- | --- |
| 375×812 | 860–908 (off-screen) | 636–684, visible | **377px → none** (the theme chip didn't wrap) |
| 390×844 | not measured | 613–661, visible | none |
| 425×834 | 779–827 (under the bottom bar at 771) | 519–567, visible | none → none |
| 430×932 | not measured | 519–567, visible | none |

Every route was rechecked at 375px for page-level overflow: none.

## Backlog (not done)

- **P1 Learning continuity:** a spaced-review queue (`dueForReview`, the open bounded challenge) and prerequisite links in the schema, so tomorrow's edition can reinforce what was weak.
- **P1 Source attribution:** add `authors` to `SourceSchema`, plus a short "what MINDRAIL adds" line per radar item. Today: title, publisher, link, and a verified date or "date not verified".
- **P2 Commute:** a "Full edition" path after the recap; Safari/iOS device test.
- **P2 OG image:** a 1200×630 card instead of the 512px icon.
