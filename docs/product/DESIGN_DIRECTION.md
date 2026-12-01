# Design Direction

## Creative concept
**Editorial newspaper meets interactive technical field guide.**

The experience should feel like a thoughtfully art-directed publication with the clarity of a modern learning tool. It must not resemble a generic SaaS admin dashboard.

## Visual language
- Background: warm ivory / paper, with a restrained dark theme.
- Primary ink: deep navy.
- Accent: muted orange for actions, emphasis, and progress.
- Secondary accent: dusty blue for diagrams and information.
- Typography: expressive editorial serif for major headlines; highly legible sans-serif for body and controls; monospaced type for code.
- Layout: strong grid, generous whitespace, thin rules, varied editorial modules.
- Illustration: technical diagrams, small editorial illustrations, annotations, and subtle paper texture.

## Components
- Masthead and edition metadata.
- Topic chips.
- Editorial feature story.
- Challenge cards with difficulty and estimated time.
- Interactive diagram canvas.
- Reading progress indicator.
- Session mode controls.
- Hint / reveal interaction.
- Source citation block.
- Local progress summary.

## Interaction principles
- Every animation should explain a concept or provide feedback.
- Prefer direct manipulation: drag, tap, step, reveal, compare.
- Include play/pause, step back/forward, and speed controls for animations.
- Respect reduced-motion settings.
- Use large touch targets and avoid hover-only interactions.
- Keep controls visible and labels understandable.

## Responsive behavior
### Desktop
Editorial grid with navigation rail, main content column, and optional contextual sidebar.

### Mobile
Single-column reading flow, compact masthead, sticky session controls only where useful, bottom navigation, touch-first diagrams. Avoid horizontal scrolling except inside intentionally scrollable code or diagram canvases.

## Accessibility
- Semantic headings and landmarks.
- Keyboard-operable interactions.
- Visible focus states.
- Adequate contrast.
- Text alternatives for diagrams.
- Reduced-motion support.
- Do not encode meaning through color alone.

## Quality bar
The visual hierarchy should remain excellent when content is long, when cards have different heights, and when an edition contains fewer items than usual. Design empty, loading, error, and offline states as first-class states.
