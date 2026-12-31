# Architecture and design

## Product
A responsive, static React portfolio for Ayesha Fatima, authored with React 19 and Vite, with all portfolio facts centralized in `src/data/content.js`. No private account, backend, or database is needed. The production artifact is static and Vercel-compatible.

## Approved design direction
**Movement:** Friendly editorial laboratory — a blend of field notebook, modern research journal, and playful hand-drawn marginalia.

**Principles:** Keep research experience immediately scannable; make the details feel human through warm paper tones and doodles; use color and interactions as cues, never as substitutes for information; keep motion gentle and optional.

**Palette:** Cream `#FFF9F0` and deep ink `#1E2A3A` provide readable paper-and-ink contrast; teal `#0FA3A3` anchors scientific trust; coral, lavender, and mint make supporting details approachable. Dark mode uses `#0D1322` with teal and lavender accents.

**Layout:** Spacious editorial sections with an offset hero, concise fact chips, a drawn research timeline, and a mobile-first stack. Skills use interactive, keyboard-accessible cards rather than percentage bars.

**Signature elements:** A procedural DNA helix; tiny friendly lab doodles; handwritten annotation accents and softly rounded notebook-paper cards.

**Interaction and motion:** Focus-visible controls, reduced-motion-aware transitions, restrained reveal effects, functional navigation and copy/email actions. Lazy-load the procedural 3D scene and retain an HTML/CSS fallback.

**Typography:** Fraunces headings, DM Sans body, Caveat doodle notes; system fallbacks remain available.

**Brand essence:** A curious, approachable early-career biotech researcher sharing her real laboratory path; warm, thoughtful, capable.

**Voice:** Clear and specific, welcoming without overstatement. Example: “Curiosity, culture by culture.” “Research-minded, people-centered.”

**Wordmark:** A compact AF monogram set inside a hand-drawn teal flask outline.

**Signature color:** Teal `#0FA3A3`.

## Implementation
- `src/data/content.js`: all biographical and experience facts provided by the user.
- `src/App.jsx`: semantic portfolio, navigation, controls and form behavior.
- `src/Scene.jsx`: lazily loaded, small procedural React Three Fiber helix and cells, plus fallback.
- `src/styles.css`: theme, layout, responsive styles, doodles, focus and reduced-motion rules.
- `public/`: favicon, route manifest, and crawler-visible metadata/artifacts.
- `vite.config.js`: Vite React and Tailwind integration; static build to `dist/`.
