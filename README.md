# TourlyTransfer – Signature Travel | Next.js

A preservation-first migration of the latest TourlyTransfer premium website demo. All 38 main pages and 88 article previews are covered by real Next.js App Router routes. The imported semantic page trees are rendered by React server components, not by iframes or serving the old HTML files. The existing CSS, imagery, published fare data, booking workflow and navigation are retained.

## Setup

Requirements: Node.js 20.9+ (Node 22 LTS recommended), npm, and an internet connection for initial dependencies.

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production build:

```bash
npm run typecheck
npm run build
npm run start
```

## Project structure

- `app/layout.tsx`: shared application layout and preview metadata.
- `app/page.tsx`: homepage.
- `app/[...slug]/page.tsx`: static generation for every other existing URL, including .html blog routes.
- `components/markup.tsx`: renders typed semantic page-tree data as actual React elements.
- `components/tour-page.tsx`: shared page composition.
- `components/legacy-interactions.tsx`: ordered, post-hydration loading for preserved interactive demo logic.
- `content/pages.json`: routes, page-specific SEO titles/descriptions and fragment references.
- `content/fragments.json`: deduplicated, editable semantic page structure and text.
- `content/business-inventory.json`: original website audit data.
- `public/assets`: original premium demo WebP images.
- `public/style.css`, `public/pages.css`: original responsive visual design.
- `public/scripts`: retained JavaScript for booking, dynamic fares, menus, filters and cinematic showcase.
- `scripts/import-legacy.mjs`: reproducible content import from the previous static export.

## Scope / production handoff

This project is a frontend client presentation demo, not the client’s original production backend. The booking flow remains simulated; no reservation, e-mail, payment or personal-data persistence occurs. Blog articles are previews, and full original translations and legal text still require authorized source/CMS access. `noindex` is intentionally retained pending launch.

The UI is rendered using Next.js and React; the existing booking and navigation interaction logic deliberately remains in the original JavaScript for fidelity. Standard HTML anchors perform full document navigation so the legacy event handlers reset reliably. A future implementation can replace these handlers one-by-one with React state/components and connect a separate NestJS API and PostgreSQL database. Do not enable payments or publish as a production replacement until the backend, pricing and original content have been verified.

## Export verification

- Dependency installation and TypeScript check passed.
- Next.js production build and static generation passed.
- All 126 demo URLs returned HTTP 200 from the production server with a rendered H1; sampled CSS, script and image URLs also returned 200.
- A graphical browser smoke test could not run because the browser executable was unavailable in the test environment. Test interactive booking and menu/filter flows manually after starting the app.
"# tourlytransfer-redesign" 
