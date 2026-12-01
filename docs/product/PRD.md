# Product Requirements Document — MINDRAIL

**Status:** Product definition / MVP planning  
**Product type:** Static-first, browser-based learning experience  
**Primary use case:** Short, focused technical learning sessions during commutes and breaks

## 1. Vision
MINDRAIL is a daily technical learning newspaper. Each edition combines editorially curated engineering knowledge with interactive lessons, coding challenges, system-design exercises, and short brain games. It should feel like opening a fascinating personal magazine—not enrolling in a course or opening a problem bank.

**Product promise:** Open today's edition, learn something useful, practise it, and leave a little sharper.

## 2. Problem
Technical learners often have fragmented resources: blogs, courses, coding platforms, videos, and bookmarks. Choosing what to study consumes time, and passive reading rarely produces durable understanding. During short commute windows, users need material that is curated, sequenced, mobile-friendly, and engaging without requiring a long setup.

## 3. Goals
- Make a useful 10–25 minute learning session available every day.
- Connect concepts, practice, and real engineering applications.
- Make technical ideas understandable through interactive visual explanations.
- Work well on phones, including intermittent connectivity.
- Personalize content locally without accounts or server-side user profiles.
- Publish fresh editions through a local Orca automation and static deployment.

## 4. Non-goals
- Monetization, subscriptions, ads, or paid tiers.
- Social feeds, leaderboards, comments, or community features in MVP.
- User accounts or cloud-synced progress.
- Arbitrary AI-generated executable frontend code.
- Replacing comprehensive courses or interview preparation plans.
- Running code on a server for each visitor.

## 5. Target audiences
### Interview-focused engineer
Wants DSA patterns, system-design practice, CS fundamentals, and interview-style reasoning.

### Curious working engineer
Wants concise engineering explainers, architecture trade-offs, implementation details, and noteworthy technical writing.

### Daily brain-training learner
Wants short logic, memory, debugging, pattern, and algorithmic-thinking exercises.

## 6. Core experience
1. User opens the site and sees the latest edition.
2. User chooses a focus track or starts the suggested session.
3. User reads a short concept and interacts with its visualization.
4. User attempts a challenge before revealing hints or solutions.
5. User explores a system-design exercise or engineering brief.
6. Completion and notes are stored locally.
7. The next edition builds on prior topics without requiring an account.

## 7. Functional requirements

### P0 — MVP
- Responsive Today’s Edition page.
- Edition archive with date and edition number.
- Onboarding with topic, level, goal, and session-duration preferences.
- Concept of the Day with structured explanation and at least one interactive visualization.
- One DSA challenge with examples, hints, test cases, explanation, and a working visualizer.
- One System Design Lab article with explorable architecture diagram.
- Engineering Brief reader with source attribution.
- Local bookmarks, completion state, notes, and preferences.
- Dark and light themes.
- Offline app shell and cached latest edition.
- JSON schema validation and graceful fallback to the last valid edition.
- Export/import/reset local learning data.

### P1 — Next
- Brain Gym with multiple playable mini-games.
- In-browser JavaScript coding playground with safe execution boundaries.
- Learning paths and spaced review prompts.
- Search and topic filters across the edition archive.
- Weekly local progress summary.
- More interactive system-design decision exercises.

### P2 — Later
- More visualization types and game templates.
- Adaptive sequencing based on locally stored mastery signals.
- Optional user-provided content feeds.
- Advanced offline download controls.

## 8. Content quality requirements
Every item must include a clear learning objective, estimated duration, difficulty where relevant, topic tags, and source attribution. Content must be original explanatory writing, not copied articles. Technical claims, dates, code examples, and external links must be checked. Do not fabricate sources, benchmarks, or publication details. Prefer a small number of excellent items over a large volume of shallow content.

## 9. Personalization
Preferences are stored on-device and applied to shared edition content. The edition may contain several tracks; the browser ranks or filters items according to user interests. The content pipeline must not need private user data.

## 10. Success measures
No third-party analytics are required. Useful local indicators:
- Edition started/completed.
- Lessons completed.
- Challenges attempted/solved.
- Time spent per learning module (approximate and local only).
- Bookmarks and revisit activity.
- Self-rated usefulness prompt (optional).

Do not optimize for raw time-on-site or streak pressure. Reward learning outcomes, not compulsive engagement.

## 11. Risks and mitigations
- **AI hallucinations:** schema validation, source checks, technical review checklist, and last-known-good edition.
- **Stale or broken links:** link validation during generation.
- **Mobile performance:** lazy-load heavy visualizations; prefer SVG for simple diagrams.
- **Offline limitations:** clearly mark features requiring network or code execution support.
- **Browser storage eviction:** explain local-only persistence and provide export/import.
- **Copyright:** link to sources and write original summaries/explanations.

## 12. MVP acceptance criteria
- A new visitor can select interests and start an edition without creating an account.
- Today’s Edition is readable and navigable on a phone viewport.
- The concept visualization responds to touch and keyboard input.
- The DSA challenge supports attempt, hints, test cases, and solution reveal.
- System-design components can be selected to inspect responsibilities and request flow.
- Progress survives reloads in the same browser.
- Export/import/reset works.
- The latest edition remains readable after it has been cached and the device goes offline.
- A malformed new edition does not break the site or replace the last valid edition.
- Production build is static-deployable to Vercel.
