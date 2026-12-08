# 07 — Learning Intelligence Specification

## Purpose

Track evidence of what the learner can do and use it to choose the next useful learning activity.

## Separate capability dimensions

Do not collapse all performance into one “mastery” score. Track, where relevant:
- Recognition
- Recall
- Conceptual understanding
- Problem solving
- Implementation
- System design
- Debugging
- Communication / explanation
- Transfer to a new context

Not every concept needs every dimension.

## Attempt evidence

Capture:
- Activity and concept IDs
- Timestamp
- Correctness / rubric result
- Confidence before answer
- Hint usage
- Attempts
- Time spent (diagnostic only, not a direct mastery proxy)
- Feedback viewed
- Whether learner retried successfully
- Activity format and difficulty

## Initial mastery model

Use transparent, explainable states:
- `unseen`
- `introduced`
- `practising`
- `developing`
- `proficient`
- `needs_review`

State changes should require multiple evidence points for important competencies. A single correct multiple-choice response must not set `proficient`.

A simple initial scoring model may combine:
- Recent independent correctness
- Difficulty
- Hint dependence
- Confidence calibration
- Recency
- Evidence across different activity types

Keep raw attempt history. Mastery is a derived view and must be recalculable.

## Review scheduling

Start with a simple SM-2-inspired or interval-based scheduler, not an opaque “AI” score.

Inputs:
- Correct / incorrect
- Confidence
- Difficulty
- Hint usage
- Time since last review
- Prior review performance

Suggested starting intervals: same session, 1 day, 3 days, 7 days, 14 days. Adapt after observed performance. These are configurable defaults, not universal science.

If wrong:
- Explain the misconception.
- Offer a different representation or worked example.
- Retry with a simpler prompt.
- Schedule earlier review.

If correct but low confidence:
- Reinforce soon with a varied question.

If correct and confident repeatedly:
- Extend interval and test transfer later.

## Adaptive difficulty

Increase challenge when learner independently succeeds across multiple attempts and formats.
Decrease scaffolding or revisit prerequisites when repeated errors occur.
Use graduated hints:
1. Nudge
2. Relevant concept
3. Partial approach
4. Worked example
5. Full solution

Do not punish the learner for asking for help. Record hint usage as context.

## Readiness

Readiness is a profile, not a guarantee of interview success.

For each role:
- Map competencies to concepts and activities.
- Define evidence thresholds.
- Show gaps and confidence.
- Distinguish “not assessed” from “weak”.
- Include practical project / experience evidence separately from quiz results.
- Avoid presenting a fabricated probability of getting hired.

## Local-first storage

Persist learner state locally using the repository's existing storage choice. If none exists, evaluate IndexedDB for structured data; use localStorage only for small preferences. Add schema versioning and migration handling.

Provide export/import of learner progress in a documented JSON format if feasible.
