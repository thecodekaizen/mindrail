# 12 — Implementation Roadmap

## Phase 0 — Audit and protect (first)
- Inspect current repository, architecture, deployed app and existing product decisions.
- Create baseline screenshots / notes.
- Identify what already exists and what is missing.
- Run current tests and build.
- Record risks.
- Do not rewrite working systems.

## Phase 1 — Coherent learning foundation
Deliver:
- Stable concept IDs and concept graph.
- Common core + initial Applied AI / FDE / backend path.
- Structured edition schema.
- Edition renderer using existing UI system.
- Local learner state with versioning.
- Retrieval quiz / recall activity.
- Basic review queue.
- Cumulative edition references.

Exit criteria:
- A learner can complete an edition, refresh, and retain progress.
- A subsequent edition can reference earlier concepts.
- Content validation runs during build.

## Phase 2 — Practice interactions
Deliver:
- Recall cards
- Quizzes
- Code completion / output prediction
- Algorithm visualisation or step-through
- Trade-off scenario
- Explain-it activity
- Cumulative weekly assessment

Exit criteria:
- Each activity records evidence against objectives.
- Feedback is accurate and specific.
- Keyboard and mobile interactions work.

## Phase 3 — Learning intelligence
Deliver:
- Concept-level mastery states
- Review scheduling
- Confidence calibration
- Weakness-based recommendations
- Adaptive hints and difficulty
- Progress / roadmap view

Exit criteria:
- Next edition uses prior attempts and due reviews.
- A weak concept is revisited in a different format.
- Mastery is not granted from one easy quiz.

## Phase 4 — Specialisation and advanced practice
Deliver:
- Applied AI curriculum depth
- FDE workflow simulations
- Backend / distributed systems track depth
- AI systems architecture progression
- Optional AI mock interviewer, only with validated rubric and user consent

## Delivery rules

- Work in small, reviewable increments.
- Run lint, typecheck, tests and production build after each phase.
- Do not claim completion without evidence.
- Keep a changelog and list deferred items.
- Prefer working vertical slices over large untested scaffolding.
