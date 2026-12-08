# 03 — Learning Science Playbook

## Design principle

Optimise for durable retrieval, transfer and performance under realistic conditions—not passive exposure or time-on-site.

The product should combine established learning techniques. No single technique is universally best; select the method that fits the objective and subject matter.

## Core techniques and product translation

### 1. Retrieval practice / active recall
Learner attempts to retrieve an answer before seeing the explanation.
- Use: flashcards, free recall, predict-the-output, blank diagrams, verbal explanation, coding from memory.
- Feedback: reveal a clear explanation after the attempt.
- Avoid: showing the answer immediately or treating recognition as recall.

### 2. Spaced practice
Revisit knowledge over time rather than massing all practice into one session.
- Use a review queue with an initial default schedule such as same session, next day, ~3 days, ~7 days, ~14 days.
- These are tunable starting defaults, not universal optimal intervals.
- Adjust based on correctness, confidence, difficulty and elapsed time.
- Allow manual review and “I need help” feedback.

### 3. Interleaving
Mix related problem types so the learner must identify the right approach.
- Use after initial instruction or once basic patterns are understood.
- Example: mix sliding window, binary search, BFS and heap problems rather than grouping all identical patterns.
- Do not interleave so aggressively that a novice lacks foundational understanding.

### 4. Self-explanation / elaboration
Ask learners to explain why a concept works, what assumptions it relies on and when it fails.
- Use “why?”, “what changes if…?”, “compare…”, “defend your choice”.
- Evaluate with explicit rubrics, not vague AI praise.

### 5. Worked examples and fading
Novices benefit from a complete worked example; then remove steps progressively.
- Stage A: fully worked solution.
- Stage B: partially completed solution.
- Stage C: independent solution.
- Stage D: novel transfer problem.
- Reduce scaffolding as demonstrated competence grows.

### 6. Dual coding / meaningful visualisation
Pair words with a useful diagram, animation or interactive representation.
- Visuals must explain relationships, state changes or structure.
- Avoid decorative animations that add cognitive load.
- Include text alternatives and keyboard-accessible controls.

### 7. Deliberate practice
Target a specific weakness with an appropriate challenge, immediate informative feedback and another attempt.
- One activity should have one or a small number of explicit objectives.
- Feedback should identify the error, explain why it matters and suggest a retry.
- Keep difficulty challenging but achievable.

### 8. Contextual variation and transfer
Revisit the same concept in a different setting.
- Example: use caching in a URL shortener, then in an AI inference gateway.
- Ask the learner to recognise when a known pattern applies and when it does not.

### 9. Metacognition and calibration
Ask learners to predict confidence before revealing results.
- Capture confidence separately from correctness.
- Highlight overconfidence (wrong + high confidence) and underconfidence (correct + low confidence).
- Do not interpret self-reported confidence as objective mastery.

### 10. Desirable difficulty
Use effortful recall, mixed practice and fading support when appropriate.
- Difficulty should serve learning, not frustration.
- Offer hints in stages.
- Let learner request a worked solution after a genuine attempt.

## Learning sequence template

For a new concept:
1. Orient: state the objective and why it matters in interviews / production.
2. Explain: concise explanation and mental model.
3. Model: worked example or visualisation.
4. Retrieve: closed-book questions.
5. Apply: practical task or simulation.
6. Explain: learner articulates reasoning.
7. Feedback: specific correction and next step.
8. Schedule: add concept to review system.
9. Transfer: revisit in a different context in a later edition.

## Assessment rules

- Multiple choice is useful for fast checks, not sufficient for mastery.
- Use free response, code, diagrams, design decisions and oral explanations where appropriate.
- Separate knowledge recall, problem solving, implementation, system thinking and communication.
- Keep correctness and confidence as separate signals.
- Track attempts over time and use recent evidence; do not overreact to one failure.
- Feedback should be actionable and technically precise.

## Game design rules

Use game mechanics to structure meaningful practice:
- Recall cards: retrieve from memory.
- Algorithm arena: predict state transitions and debug.
- Architecture builder: make and justify design choices.
- Debugging detective: infer root cause from evidence.
- Trade-off battle: choose and defend an engineering decision.
- Code completion: reconstruct logic and test edge cases.
- Explain-it: articulate a concept under interview constraints.
- Concept connections: map dependencies and relationships.

Do not reward random clicking, guessing, speed alone or simply opening content.

## Motivation principles

Support:
- Autonomy: learner can choose a track, session length and sometimes activity.
- Competence: visible, evidence-based progress and clear feedback.
- Relatedness: optional peer / mentor context in future, not required for MVP.

Avoid:
- Punitive streak loss.
- Public leaderboards as a default.
- XP inflation.
- Shame or fear messaging.
- Artificial urgency and endless feeds.

## Research references for the research library

Use these as starting references; verify exact details before making public evidence claims:
- Dunlosky et al. (2013), “Improving Students’ Learning With Effective Learning Techniques”, Psychological Science in the Public Interest. DOI: 10.1177/1529100612453266.
- Weinstein, Madan & Sumeracki (2018), “Teaching the Science of Learning”, Cognitive Research: Principles and Implications. DOI: 10.1186/s41235-017-0087-y.
- Carpenter, Pan & Butler (2022), “The Science of Effective Learning With Spacing and Retrieval Practice”, Nature Reviews Psychology. DOI: 10.1038/s44159-022-00089-1.
- Sailer & Homner (2020), “The Gamification of Learning: a Meta-analysis”, Educational Psychology Review. DOI: 10.1007/s10648-019-09498-w.
- Roediger & Karpicke (2006), “Test-Enhanced Learning”, Psychological Science. DOI: 10.1111/j.1467-9280.2006.01693.x.
- Karpicke & Blunt (2011), “Retrieval Practice Produces More Learning than Elaborative Studying with Concept Mapping”, Science. DOI: 10.1126/science.1199327.

Do not cite this document as proof that every game mechanic works. Validate methods against primary literature and the task being taught.
