# Design system

The direction is in `product/DESIGN_DIRECTION.md` (editorial paper, navy ink, muted orange, serif headlines), with the global principles applied: calm not addictive, honest data, one screen first.

## Tokens (`src/styles/app.css`)

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | #F6F1E7 | #10151F | page |
| `--surface` | #FFFCF6 | #182131 | cards |
| `--ink` | #14213D | #EDE6D8 | text, primary buttons |
| `--ink-2` / `--ink-3` | #44506A / #6B7387 | | secondary / faint text |
| `--rule` | #DDD3C1 | #2A3447 | 1px borders |
| `--accent` | #C4561F | #E8814B | session CTA, progress, kickers |
| `--blue` | #4F6F9A | #8FB0D9 | links, diagrams |
| `--good` / `--bad` / `--warn` | | | answer feedback only, never for pressure |

Type: Fraunces (headlines, stats), Inter (body/UI), JetBrains Mono (code). Radius: 14px cards, 10px buttons. Almost no shadows.

## Patterns

- **Every page:** next action → 2–4 stat tiles → one picture (grid, bars, diagram) → plain links.
- **Progress without pressure:** "X of 7 days" and a 28-day grid where a miss is an empty square. No streak counters, flames or red. XP comes from finished items and correct first answers; mastery is shown as coarse bands, and the copy says it isn't a test.
- **Honest states:** empty states say what will appear and how; the offline banner says what works; unverified dates say so; classic radar items are labelled as not news; planned topics are labelled as planned.
- **Interaction:** touch targets ≥ 44px (primary 48px); `aria-pressed` on toggles and chips; `role="img"` + `aria-label` on charts and diagrams; stepper visualizations support ←/→; reduced motion is respected.
- **Navigation:** desktop has a 9-item sidebar plus ⌘K palette; phone has a top bar (search, theme, menu) plus a 5-tab bottom bar (Edition, Practice, Lab, Games, Saved).

## Verified (production build, Chrome)

All 17 routes render with no horizontal overflow at a 500px viewport. Desktop and mobile were screenshot-checked for Today, DSA, the lab and the hash ring.
