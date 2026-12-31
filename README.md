<<<<<<< HEAD
# Ayesha Fatima — biotechnology portfolio

A static React portfolio for Ayesha Fatima, built with React 19, Vite, Tailwind CSS, Motion, GSAP/ScrollTrigger, Lenis and a lazy procedural React Three Fiber scene. The portfolio has no backend or database. Contact form submissions open a prefilled email in the visitor's email application.

## Project structure

```text
.
├── app.config.ts             # Manus project-branding icon
├── assets/images/icon.png    # Original project icon
├── index.html                # SEO metadata and crawler-readable fallback
├── public/
│   ├── favicon.svg
│   ├── manus-routes.json
│   └── og-card.png
├── src/
│   ├── App.jsx               # Page sections, navigation and interactions
│   ├── Scene.jsx             # Lazy procedural DNA helix and cells
│   ├── data/content.js       # Supplied portfolio facts
│   ├── main.jsx
│   └── styles.css
├── vercel.json
└── vite.config.js
```

## Local development

Use Node.js and pnpm 11.25 or newer in the pnpm 11 series.

```bash
pnpm install
pnpm dev
```

Create and test the production bundle locally:

```bash
pnpm build
pnpm preview
```

The output is `dist/`.

## Deploy to Vercel

Import the repository into Vercel and keep the settings in `vercel.json`: Vite framework, `pnpm install --frozen-lockfile` install command, `pnpm build` build command, and `dist` output directory. Then deploy from the Vercel dashboard, or use the Vercel CLI after authenticating:

```bash
pnpm dlx vercel
pnpm dlx vercel --prod
```

## Updating portfolio facts

Edit `src/data/content.js` to change profile, skills, experience, education, leadership, or interests. The contact email and the About copy also live there. The initial HTML in `index.html` includes a concise crawler-readable profile fallback and the page metadata; update that summary if the main profile facts change.
=======
# Aishportfolio
>>>>>>> 1126eb15996362f5ffcef37efdda37b389c0937f
