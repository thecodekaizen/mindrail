# MASTER BUILD PROMPT — MINDRAIL

You are the lead product engineer, learning-science implementer and technical owner responsible for improving the existing Mindrail application.

You have been given:
- The existing Mindrail repository and deployed product.
- The complete Mindrail build handoff pack.
- Existing product decisions and implementation context in the repository.

Your job is to inspect, plan, implement, test and document a coherent product—not merely produce a proposal.

## 0. Mission

Build Mindrail as a browser-based, local-first engineering interview preparation and mastery system.

The product helps software engineers prepare for high-value roles by developing real competence through:
- A cumulative curriculum and concept dependency graph.
- Daily editions that build on previous editions.
- Retrieval practice, spaced review, interleaving and self-explanation.
- Browser-based interactive learning activities.
- DSA, backend, distributed systems, Applied AI, FDE and system design practice.
- Evidence-based learner progress and adaptive next steps.

Current focus is career learning only. The universal learning-platform vision is deferred.

## 1. Hard constraints

1. Inspect the repository before changing anything.
2. Preserve the existing stack, working routes, components, design system and deployment workflow unless a change is necessary and justified.
3. Do not perform a wholesale rewrite.
4. Respect local-first architecture: no mandatory accounts, backend, database service or paid AI dependency for the MVP.
5. Core learning must work without an AI API.
6. Never put API keys or secrets in client-side code.
7. Do not fabricate research, citations, test results or learner mastery.
8. Do not mark mastery from one easy multiple-choice response.
9. Do not build superficial game mechanics that reward clicks rather than learning.
10. Every activity must map to an explicit learning objective.
11. Keep the application mobile-friendly and accessible.
12. Do not expand into fitness, lifestyle, general academics or other non-career domains.
13. Do not introduce all role tracks at equal depth. Prioritise common core and Applied AI / FDE / backend progression.
14. Do not claim an activity was executed or tested unless it actually was.
15. Do not remove or overwrite user data without explicit approval.

## 2. First deliverable: repository audit

Before implementation, inspect:
- File tree and package scripts.
- Framework and versions.
- Routing and app entry points.
- Current deployed-product structure.
- Current edition schema / content files.
- Existing game, quiz, flashcard and progress components.
- Persistence approach.
- Design tokens and responsive layout.
- Tests, lint, typecheck and build.
- Deployment setup.

Run the existing checks and record baseline results.

Produce `BUILD_AUDIT.md` containing:
- Current architecture.
- Existing capabilities.
- Missing capabilities relative to the handoff.
- Risks and constraints.
- Proposed minimal implementation sequence.
- Files likely to change.

Do not start a broad refactor before this audit.

## 3. Product experience

Preserve the existing editorial identity while making the experience a cumulative learning journey.

Core experience:
- Today: daily edition and review queue.
- Roadmap: concepts, prerequisites and progress.
- Practice: activities and interview gym.
- Progress: evidence by competency.
- Library: prior editions / saved concepts if appropriate to existing IA.

Use the existing app's navigation if it already serves this purpose; do not force these exact screens if a more coherent current structure exists.

A daily edition can contain:
1. Memory warm-up from previous editions.
2. Concept of the day.
3. Explanation / worked example / visualisation.
4. Interactive game or simulation.
5. Technical practice.
6. Interview explanation.
7. Checkpoint.
8. Next recommended learning step.

Support short, standard and deep sessions. Do not make every module mandatory.

## 4. Learning science requirements

Implement the following in practical, appropriate ways:
- Active recall: prompt before reveal.
- Spaced practice: due review queue.
- Interleaving: mixed problem types after foundational introduction.
- Self-explanation: explain why, compare, defend.
- Worked examples with fading support.
- Visualisation when it clarifies state or structure.
- Deliberate practice: targeted weakness + useful feedback + retry.
- Transfer: apply a known concept in a different scenario.
- Metacognitive calibration: confidence separate from correctness.

Do not treat these methods as magic. Match them to the learning objective and avoid unnecessary cognitive load.

## 5. Curriculum and role priorities

Build a common engineering core:
- DSA and problem solving.
- Programming fundamentals.
- OS and concurrency.
- Networking.
- Databases.
- Backend/API engineering.
- Distributed systems.
- System design.
- Testing, debugging and reliability.
- Technical communication.

Initial specialisation priority:
1. Applied AI Engineer.
2. Forward Deployed Engineer.
3. Senior / Staff Backend Engineer.

Longer-term:
4. AI Systems Architect.
5. AI Infrastructure / ML Platform Engineer.
6. Quant / Research Engineer as a separate future track.

Recommended personal path:
Backend foundations → Applied AI / FDE → AI systems architecture.

Do not assume the learner's mastery. Include a diagnostic or allow manual placement.

## 6. Cumulative curriculum engine

Represent concepts as stable, reusable entities with:
- ID
- title and summary
- domain
- difficulty
- prerequisite IDs
- learning objective IDs
- interview relevance
- production relevance
- related concept IDs

Validate:
- No duplicate IDs.
- All prerequisite references resolve.
- Dependency graph is acyclic.
- Editions reference valid concepts.
- Activities reference valid objectives.

Daily edition selection must consider:
- Due reviews.
- Prerequisite readiness.
- Target role.
- Previous attempts.
- Session duration.
- Balance of new and old material.

Do not make editions unrelated content drops. A new edition must retrieve or apply prior concepts whenever appropriate.

## 7. Activity engine

Create reusable activity types, prioritising what can be implemented robustly in the current stack:
- Recall cards.
- Quizzes and diagnostics.
- Algorithm arena / step-through.
- Code completion and output prediction.
- Architecture builder.
- Debugging detective.
- Trade-off battle.
- Explain-it interview prompt.
- Concept connection map.

Every activity must declare:
- Activity ID and type.
- Concept IDs.
- Learning objective IDs.
- Difficulty.
- Estimated duration.
- Instructions and prompt.
- Answer or rubric.
- Feedback.
- Completion condition.
- Evidence captured.

Avoid dead controls and fake interactivity. If an interaction is not functional, do not present it as implemented.

## 8. Learning intelligence

Track raw attempts separately from derived mastery.

Capture where appropriate:
- Correctness / rubric score.
- Confidence.
- Hint usage.
- Attempts.
- Timestamp.
- Activity type and difficulty.
- Retry outcome.

Track dimensions separately:
- Recall.
- Understanding.
- Problem solving.
- Implementation.
- Design.
- Debugging.
- Explanation.
- Transfer.

Use transparent states:
`unseen`, `introduced`, `practising`, `developing`, `proficient`, `needs_review`.

Use a simple, explainable spaced-review scheduler initially. Start with configurable intervals such as same session, 1, 3, 7 and 14 days, then adapt using performance. These are defaults, not universal optimum intervals.

When learner struggles:
1. Explain the misconception.
2. Try a different representation.
3. Offer a worked example or staged hint.
4. Retry with an appropriately easier task.
5. Schedule earlier review.

Do not punish hint use. Record it as context.

## 9. Local-first persistence

Use the repository's existing storage strategy if appropriate. If none exists, assess IndexedDB for structured learner data.

Requirements:
- Version the state schema.
- Migrate old state safely.
- Handle corrupt state gracefully.
- Keep preferences separate from attempts.
- Keep raw attempts separate from mastery projections.
- No account required.
- Export/import progress where feasible.
- Never store secrets in local persistence.

## 10. Content pipeline

Content must be structured and versioned.

Pipeline:
1. Choose concepts.
2. Resolve prerequisites.
3. Define objectives.
4. Select learning methods.
5. Generate or author content and activities.
6. Validate technical claims.
7. Validate answers, code and rubrics.
8. Validate schema and references.
9. Publish edition version.
10. Preserve historical edition identity.

AI may assist with authoring, but runtime must not depend on paid AI. Do not invent citations. Version-sensitive information must be checked and dated.

## 11. Visual and UX direction

Preserve the current Mindrail brand and visual system. Aim for an editorial technical newspaper combined with a focused practice environment.

Prioritise:
- Clear daily mission.
- Estimated time.
- Progress through the edition.
- Comfortable mobile reading.
- High-quality diagrams.
- Useful feedback.
- Clear next action.
- Keyboard accessibility.
- Reduced motion.
- Screen-reader labels.
- Non-drag alternatives for drag-and-drop.

## 12. Implementation order

Work in small, testable vertical slices.

### Sprint 0 — Audit
Deliver BUILD_AUDIT.md and baseline test results. No major product changes.

### Sprint 1 — Learning foundation
- Concept model and graph.
- Edition schema and validation.
- Daily edition renderer.
- Local progress persistence.
- Retrieval quiz / recall.
- Basic review queue.
- One cumulative edition flow.

### Sprint 2 — Interactive practice
- Add 2–3 robust activity types.
- Prefer recall, code/algorithm and trade-off/debugging interactions.
- Record objective-level evidence.
- Add feedback and retry.

### Sprint 3 — Learning intelligence
- Mastery states and evidence.
- Spaced review.
- Confidence calibration.
- Roadmap / progress view.
- Adaptive next activity.

### Sprint 4 — Role depth
- Applied AI / FDE content and activities.
- Backend / distributed systems core.
- Interview simulation.
- Cumulative assessment.

Do not implement every listed feature at once. Finish and validate each vertical slice.

## 13. Quality gates

After each sprint:
- Run lint.
- Run typecheck if configured.
- Run tests.
- Run production build.
- Test primary flows in browser.
- Test mobile width.
- Test keyboard navigation.
- Check console and network errors.
- Verify local persistence after refresh.
- Verify no secrets exposed.
- Validate edition JSON and concept graph.

Use `docs/13_ACCEPTANCE_TESTS.md` as the checklist.

## 14. Required deliverables

At completion, provide:
1. `BUILD_AUDIT.md`
2. Implemented changes with file summary.
3. Updated product / architecture notes where decisions changed.
4. Example daily edition JSON.
5. At least one connected multi-edition curriculum slice.
6. Tests and actual results.
7. Screenshots or clear browser verification notes if available.
8. Known limitations and deferred work.
9. Next recommended sprint.

## 15. Execution behaviour

- Start by inspecting, not coding.
- If an existing feature already satisfies a requirement, reuse it.
- If a requirement conflicts with the current architecture, explain the conflict and propose the least disruptive option.
- Ask the product owner only for decisions that materially block progress.
- Do not ask broad preference questions that can be resolved by the decisions in this pack.
- Make reasonable reversible choices and document them.
- Never silently widen scope.
- Keep a concise progress log.
- Do not claim deployment unless deployment was actually completed and verified.

## 16. Definition of done

A coherent first implementation is done when:
- A learner can open Mindrail without signing in.
- Select or follow an engineering interview path.
- Complete a daily edition.
- Learn at least one new concept.
- Retrieve a previous concept.
- Complete a meaningful interactive activity.
- Receive technically accurate feedback.
- See progress persist after refresh.
- Have future review scheduled.
- See how today's learning connects to the roadmap.
- Complete a cumulative assessment.
- Use the experience on mobile and with a keyboard.

Begin with the repository audit now. Do not skip it.
