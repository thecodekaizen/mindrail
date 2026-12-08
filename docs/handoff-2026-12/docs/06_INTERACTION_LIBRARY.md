# 06 — Browser Interaction Library

Build reusable interaction components. Each activity must declare its objective, input type, feedback, completion condition and evidence captured.

## 1. Recall cards
- Prompt-first, answer hidden until reveal.
- Support confidence and “known / unsure / missed” rating.
- Use short, atomic prompts.
- Include conceptual, comparison, trade-off and application cards.
- Do not overuse definition-only cards.

## 2. Quiz / diagnostic
- Multiple choice for quick discrimination checks.
- Multi-select where several answers can be correct.
- Short answer for recall.
- Explain-why prompt for reasoning.
- Include answer explanation and why distractors are wrong.
- Randomise only where it does not compromise ordered learning.

## 3. Algorithm arena
- Predict next state of algorithm.
- Step through pointers, queues, stacks, trees or graphs.
- Identify invariant.
- Find bug / edge case.
- Complete missing code.
- Run tests where safe execution is supported.
- Capture complexity explanation separately from code correctness.

## 4. Architecture builder
- Place components and connect data flows.
- Select storage, cache, queue, API and scaling strategy.
- Add failure modes and constraints.
- Provide feedback on missing requirements and trade-offs.
- Avoid simplistic single “correct architecture” scoring.
- Use a rubric: requirements, correctness, scalability, reliability, security, cost, observability, trade-offs.

## 5. Debugging detective
- Present logs, traces, metrics, symptoms and recent changes.
- Ask learner to form a hypothesis before revealing more evidence.
- Allow evidence requests.
- Require root cause and remediation.
- Score evidence use and reasoning, not just final guess.

## 6. Trade-off battle
- Present a scenario with explicit constraints.
- Ask learner to choose and justify.
- Explain where alternatives would be better.
- Avoid absolute claims where trade-offs are contextual.

## 7. Code completion / implementation
- Provide starter code and visible tests.
- Include edge cases and constraints.
- Use sandboxed execution if available; otherwise clearly label static review.
- Never claim code passed tests if it was not executed.
- Do not expose hidden test cases as “secure”.

## 8. Explain-it / interview simulator
- Text response initially; speech can be later.
- Prompt learner to explain in their own words.
- Rubric: correctness, completeness, structure, clarity, trade-offs, examples.
- Provide specific missing points and a retry prompt.
- AI evaluation is advisory unless validated against a robust rubric and reference examples.

## 9. Concept connections
- Build a graph or relationship map.
- Ask “what depends on this?” and “what changes if this assumption fails?”
- Assess causal reasoning and transfer.

## Activity contract

Every activity must specify:
- `activity_id`
- `type`
- `concept_ids`
- `objective_ids`
- `difficulty`
- `estimated_minutes`
- `instructions`
- `content` / `prompt`
- `answer` or evaluation rubric
- `feedback`
- `completion_rule`
- `evidence_fields`

## Accessibility

- Keyboard support for all interactions.
- Visible focus states.
- Screen-reader labels.
- No colour-only correctness indicators.
- Respect reduced-motion preference.
- Provide non-drag alternative for drag-and-drop.
- Avoid tiny touch targets.
- Ensure diagrams have text descriptions.
