# Mindrail — Build Handoff Pack

**Purpose:** A complete product, learning-design, architecture, content, QA and execution handoff for the agent building Mindrail.

**Product direction:** Mindrail is currently a browser-based, local-first career learning and interview-preparation system. Its first job is to help a software engineer become competitive for demanding, high-value engineering roles through cumulative, evidence-informed learning and deliberate interview practice.

**Important:** This pack is a build specification, not permission to discard or rewrite the existing application. The implementing agent must first inspect the current repository, preserve working features and established design decisions, and make the smallest coherent changes needed.

## Read in this order

1. `docs/01_PRODUCT_BRIEF.md`
2. `docs/02_DECISIONS_AND_GUARDRAILS.md`
3. `docs/03_LEARNING_SCIENCE_PLAYBOOK.md`
4. `docs/04_CURRICULUM_AND_ROLE_PATHS.md`
5. `docs/05_DAILY_EDITION_SPEC.md`
6. `docs/06_INTERACTION_LIBRARY.md`
7. `docs/07_LEARNING_INTELLIGENCE_SPEC.md`
8. `docs/08_ARCHITECTURE_AND_DATA_MODEL.md`
9. `docs/09_CONTENT_PIPELINE.md`
10. `docs/10_UX_AND_VISUAL_DIRECTION.md`
11. `docs/11_METRICS_AND_VALIDATION.md`
12. `docs/12_IMPLEMENTATION_ROADMAP.md`
13. `docs/13_ACCEPTANCE_TESTS.md`
14. `schemas/edition.schema.json`
15. `prompts/MASTER_BUILD_PROMPT.md`

## Non-negotiable product principles

- Career-focused now; universal learning platform is a future horizon, not MVP scope.
- Interview readiness is the initial outcome, but the product trains genuine engineering competence rather than interview tricks alone.
- Local-first, browser-based, no mandatory account and no backend dependency for the initial product.
- Existing architecture, stack, UX and features must be inspected before making implementation choices.
- Daily editions form a connected roadmap. They are not unrelated daily content drops.
- Activities must assess or build a stated learning objective. Game mechanics are not decorative.
- Progress is based on demonstrated competence, not time spent, clicks, streaks or content consumption.
- Technical answers and generated code must be validated; AI output is not automatically correct.
- The user should be able to choose a shorter session and still receive meaningful learning.
- Do not build all role tracks equally at launch. Start with a common engineering core and a focused path toward Applied AI / FDE, leveraging backend strengths.

## How to use the master prompt

Give `prompts/MASTER_BUILD_PROMPT.md` to the coding agent together with this ZIP and access to the current Mindrail repository. Ask it to execute in phases, report findings before risky changes, keep a changelog, and run the acceptance tests.
