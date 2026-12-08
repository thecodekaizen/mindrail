# 09 — Content Pipeline

## Principle

Content is structured, versioned and validated. AI can accelerate authoring, but a human or deterministic validation process must approve high-stakes technical explanations and assessments.

## Pipeline

1. Select concepts from the curriculum graph.
2. Resolve prerequisite concepts and prior editions.
3. Define learning objectives and assessment criteria.
4. Select suitable learning techniques and activity formats.
5. Draft explanation, examples, diagrams and activities.
6. Generate answer keys and rubrics.
7. Validate technical claims and code.
8. Validate JSON schema and graph references.
9. Run tests and editorial checks.
10. Publish immutable edition version.
11. Record source references and review status.

## Content requirements

Every concept:
- One clear definition.
- Why it matters.
- Mental model.
- Worked example.
- Assumptions and limitations.
- Common misconceptions.
- Production application.
- Trade-offs.
- Interview probes.
- Prerequisites and next concepts.

Every activity:
- One explicit learning objective.
- Correct answer or scoring rubric.
- Useful feedback.
- At least one plausible misconception / failure mode.
- Estimated time.
- Difficulty and prerequisites.

## AI authoring instructions

AI-generated content must:
- Use the supplied concept graph and source material.
- Never invent citations.
- Mark uncertain or version-sensitive claims for verification.
- Avoid stale model/API instructions.
- Include tests for generated code where feasible.
- Avoid answer ambiguity unless the exercise explicitly tests trade-offs.
- Produce structured JSON conforming to schema.
- Include editorial review status.

## Technical validation

- Code exercises: execute public tests in a safe environment.
- Algorithm questions: verify expected output and complexity.
- Architecture questions: use rubric with acceptable alternatives.
- Factual concepts: cite authoritative documentation or primary sources in the internal content record.
- Version-sensitive topics: record “last verified” date and relevant version.
- Never state “tested” unless tests actually ran.

## Publishing

- Keep content separate from UI components.
- Validate all edition JSON during build.
- Fail the build for missing references, invalid schema, duplicate IDs or graph cycles.
- Keep edition version and content version visible in metadata.
- Corrections should not silently rewrite historical learner evidence.
