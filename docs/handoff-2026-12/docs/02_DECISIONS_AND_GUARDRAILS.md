# 02 — Decisions and Guardrails

This document is the decision authority unless the repository reveals an existing, explicitly established decision that conflicts. If a conflict exists, document it and ask before replacing a working architecture.

## Locked decisions

| Area | Decision |
|---|---|
| Product | Mindrail |
| Current mission | Career-focused engineering mastery and interview preparation |
| Future vision | Universal learning platform, explicitly deferred |
| Interface | Browser-based |
| Initial architecture | Local-first |
| Accounts | No mandatory accounts |
| Backend | No backend dependency for initial MVP |
| Progress | Persist locally; provide export/import if feasible |
| Content | Structured, versioned daily editions |
| Learning | Hybrid: editorial, visual, interactive, coding, recall and explanation |
| Curriculum | Cumulative learning graph, not disconnected daily posts |
| AI | Optional content authoring / local LLM / BYOK integrations; core experience must work without paid AI |
| Publishing | Preserve existing GitHub → Vercel workflow if present |
| Initial role emphasis | Common engineering core + Applied AI / FDE / backend bridge |
| Success | Demonstrated mastery and retention, not engagement vanity metrics |

## Product priorities

P0:
- Repository and current-product audit.
- Curriculum / concept graph.
- Edition data model and schema validation.
- Daily edition renderer.
- Retrieval practice and quizzes.
- Local progress persistence.
- Review queue and basic spaced scheduling.
- DSA / technical practice representation.
- Cumulative assessment.
- Mobile usability and accessibility.

P1:
- Interactive algorithm visualisations.
- Debugging scenarios.
- Architecture builder.
- Interview explanation practice.
- Adaptive difficulty.
- Export/import of learner state.
- Role-specific readiness dashboard.

P2:
- Optional AI mock interview feedback.
- Optional local LLM / BYOK authoring or coaching.
- Additional role tracks.
- Cloud sync, only if later validated.

## Guardrails

1. Do not replace the existing framework, routing, styling system, data fetching or deployment model merely because another stack is preferred.
2. Do not introduce a database, authentication or server dependency to solve a problem that can be handled locally.
3. Do not store API keys or secrets in browser code, local storage, source control or published content.
4. Do not expose answer keys or hidden test cases in a way that undermines assessment. For a fully static client-only app, acknowledge that client-delivered content is inspectable; use public practice tests and avoid claiming secure proctoring.
5. Do not label a learner “mastered” from one multiple-choice answer.
6. Do not use streaks, XP or completion percentage as proxies for competence.
7. Do not make every daily activity mandatory. Support short, standard and deep sessions.
8. Do not use timers as the primary measure of ability. Timed practice should be an explicit mode.
9. Do not generate technically questionable content without validation and provenance.
10. Do not make unsupported claims such as “scientifically proven to make you crack interviews.”
11. Avoid shame-based feedback, punitive streak loss and manipulative engagement loops.
12. Keep the broader universal learning vision out of MVP navigation and scope.

## User-specific initial learning path

Recommended starting path:
Backend engineering foundations → Applied AI Engineer / FDE → AI systems architecture.

This is a suggested path based on existing backend experience, not a restriction on the product's future audience. The learner can select other supported tracks later.
