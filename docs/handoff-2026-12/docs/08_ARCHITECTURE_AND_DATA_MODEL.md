# 08 — Architecture and Data Model

## First action: inspect the repository

Before implementation, report:
- Framework and version
- Routing structure
- Current components and design system
- Current edition/content format
- Existing persistence strategy
- Build and deployment commands
- Test and lint setup
- Existing analytics / error handling
- Current app limitations and known bugs

Do not assume Next.js, React, TypeScript or any other stack until inspected.

## Target architecture (logical)

1. **Presentation layer** — edition UI, dashboard, activity components.
2. **Curriculum layer** — tracks, paths, concepts, dependencies and objectives.
3. **Content layer** — versioned editions, resources, activities and rubrics.
4. **Learning state layer** — attempts, mastery, review queue and preferences.
5. **Publishing layer** — static content build / JSON delivery.
6. **Optional AI authoring layer** — development-time content generation, not a required runtime service.

## Local-first rules

- Core edition must load and work without account or backend.
- Store learner state on device.
- Version persisted data.
- Handle corrupt or unsupported state gracefully.
- Provide reset with confirmation and export/import where possible.
- Do not store secrets in browser storage.
- Make offline capability an enhancement only if it fits existing architecture.

## Suggested entities

### CareerTrack
`id`, `title`, `description`, `role_tags`, `priority`, `status`

### LearningPath
`id`, `track_id`, `title`, `description`, `ordered_concept_ids`, `version`

### Concept
`id`, `title`, `summary`, `domain`, `difficulty`, `prerequisite_ids`, `objective_ids`, `interview_relevance`, `production_relevance`, `related_concept_ids`

### LearningObjective
`id`, `concept_id`, `verb`, `statement`, `assessment_methods`, `rubric_id`

### Resource
`id`, `concept_id`, `type`, `title`, `body_or_uri`, `source_refs`, `version`

### Activity
`id`, `type`, `concept_ids`, `objective_ids`, `difficulty`, `estimated_minutes`, `payload`, `evaluation`, `feedback`

### DailyEdition
`id`, `date`, `edition_number`, `theme`, `concept_ids`, `activity_ids`, `estimated_minutes`, `version`, `status`

### Attempt
`id`, `activity_id`, `concept_ids`, `timestamp`, `result`, `confidence`, `hint_level`, `duration_ms`, `feedback_seen`, `retry_result`

### MasteryRecord
`concept_id`, `dimension`, `state`, `derived_score`, `evidence_count`, `last_evidence_at`, `next_review_at`, `algorithm_version`

### LearnerProfile
`target_role_ids`, `session_preference`, `difficulty_preference`, `created_at`, `schema_version`

## Important design choices

- Keep concept identity stable across editions.
- Keep edition content immutable once published; publish a new version for corrections.
- Keep raw attempts separate from derived mastery.
- Keep activities reusable across editions.
- Use explicit references, not duplicated concept text.
- Validate all content against a schema in CI/build.
- Validate concept graph has no cycles and prerequisites exist.
- Keep answer keys and evaluation rules separate from learner-visible prompt where practical, while acknowledging client-side static content is inspectable.

## Performance and quality

- Avoid shipping all future content if unnecessary.
- Lazy-load heavy interactive modules.
- Keep first contentful experience fast.
- Use semantic HTML and accessible controls.
- Test mobile layout at narrow widths.
- Respect reduced motion.
- Keep bundle size under observation.
