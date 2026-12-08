# 05 — Daily Edition Specification

## Purpose

A daily edition is a generated learning session, not a standalone article. It must connect new learning to prior concepts and provide measurable practice.

## Session lengths

Support adaptive / selectable:
- Short: approximately 20–30 minutes.
- Standard: approximately 45–60 minutes.
- Deep: approximately 75–90 minutes.

These are planning estimates, not promises. The learner can skip or defer optional modules without losing progress.

## Standard edition modules

1. **Memory warm-up** — 3–5 review prompts from previous editions.
2. **Concept of the day** — concise editorial learning material.
3. **Visual / worked example** — diagram, animation or annotated example.
4. **Interactive activity** — one meaningful game or simulation.
5. **Technical practice** — DSA, coding, debugging or design exercise.
6. **Interview gym** — explain, defend or solve under interview-style conditions.
7. **Checkpoint** — short assessment and confidence calibration.
8. **Next step** — review scheduling and next roadmap node.

Not every edition needs every module. Select modules based on learning objectives and time budget.

## Edition progression

Use a flexible cycle:
- Discover: introduce a concept and mental model.
- Understand: explain with worked examples.
- Apply: solve a relevant task.
- Integrate: connect it with prior knowledge.
- Assess: cumulative independent performance.

A concept may span multiple editions. Do not force all topics into a five-day sequence.

## Weekly rhythm

Example:
- Editions 1–4: introduce and practise a connected concept cluster.
- Edition 5: integrate with a practical scenario.
- Edition 6: mixed practice and interview explanation.
- Edition 7: cumulative assessment and remediation.

This is a template, not a mandatory calendar.

## Daily edition selection algorithm (initial)

1. Load learner profile and target path.
2. Load due reviews.
3. Identify prerequisite-ready concepts.
4. Select new concept(s) based on path and available time.
5. Select activities aligned to objectives.
6. Include at least one retrieval item from prior learning when available.
7. Avoid overloading one domain.
8. Produce edition with estimated duration and optional activities.
9. Persist attempts and schedule updates locally.
10. Recommend next step.

## Editorial standard

Every new concept page should answer:
- What is it?
- Why does it matter?
- How does it work?
- What assumptions does it rely on?
- What are common failure modes?
- When would an engineer use it?
- What are the trade-offs?
- How might an interviewer probe it?
- What should the learner know first?
- What should they learn next?

## Cumulative requirement

At least some daily activity must depend on earlier concepts. Weekly assessments must sample across the week's concepts and relevant prerequisites. Do not simply label unrelated content “cumulative”.
