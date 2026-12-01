# Technical Architecture

## 1. Architecture summary
MINDRAIL is a static-first web application. A local automation creates validated edition data, commits it to GitHub, and triggers Vercel deployment. The deployed frontend serves shared edition files. Each visitor's preferences and learning progress remain in that visitor's browser.

## 2. Recommended stack
- React + TypeScript + Vite
- Tailwind CSS; accessible component primitives
- Motion for restrained UI animation
- SVG for simple educational diagrams
- D3.js for data-driven visualizations
- PixiJS for selected high-performance 2D games
- React Flow for explorable system architecture diagrams
- CodeMirror or Monaco only if an actual code editor is needed
- IndexedDB for user-local data
- Service Worker + Cache Storage for offline shell/content
- Vercel static deployment

Do not install every library at the beginning. Add a dependency only when a real feature needs it.

## 3. Runtime boundaries
### Build-time / local automation
- Collect public source metadata and links.
- Curate and generate editorial content.
- Generate structured lesson and visualization data.
- Validate schema, links, source metadata, and editorial checks.
- Commit content files.
- Trigger deployment.

### Browser runtime
- Render trusted, predefined React components.
- Load edition JSON.
- Apply local preferences to shared content.
- Persist local progress and settings.
- Run safe, bounded client-side interactions.
- Cache shell and selected content.

### Vercel
- Static asset hosting and CDN delivery.
- No per-user content generation.
- No user-progress database.
- No API route required for the MVP.

## 4. Suggested repository structure
```text
src/
  app/
  components/
  features/
    edition/
    reader/
    dsa/
    system-design/
    brain-gym/
    tech-radar/
    progress/
    settings/
  visualizations/
  games/
  hooks/
  lib/
  styles/
  types/
content/
  editions/YYYY/MM/DD/edition.json
  schemas/
public/
  illustrations/
  icons/
scripts/
  validate-edition/
  validate-links/
automation/
  prompts/
  source-config/
docs/
```

## 5. Content rendering
AI output must be structured data, never arbitrary JSX, HTML, or executable JavaScript. Use a registry of trusted block types, for example:
- `prose`
- `callout`
- `code`
- `diagram`
- `interactive_visualization`
- `quiz`
- `source_list`
- `comparison`

Unknown block types should fail validation or render a safe fallback.

## 6. Edition loading
- Load the latest edition manifest.
- Validate required fields at runtime as a defensive measure.
- If latest edition fails, load the most recent known-good cached edition.
- Display edition date and offline/stale status.
- Do not break the app when optional content is missing.

## 7. Security
- Do not execute generated code from edition JSON.
- Avoid `eval` and dynamic function construction.
- If offering a coding playground, isolate execution in a Web Worker or sandboxed iframe with strict resource limits; explain that browser-side execution is not a security boundary for arbitrary hostile code.
- Sanitize and validate external URLs.
- Do not embed secrets in the static site.
- Do not place provider API keys in frontend bundles.

## 8. Performance
- Code-split heavy modules.
- Lazy-load PixiJS, D3, and editor packages.
- Prefer SVG for small diagrams.
- Use responsive images and modern formats.
- Avoid large animation loops when a static or step-based explanation is clearer.
- Test on mobile CPU and constrained network profiles.

## 9. Deployment
GitHub is the source of truth. A validated content commit triggers Vercel build and deployment. Keep content generation separate from frontend deployment so the site can still deploy even if a daily generation run fails.
