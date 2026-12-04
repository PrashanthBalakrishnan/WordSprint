# Copilot Instructions

## Commands

Run from the repository root (Node >= 22.12.0):

- `npm run dev` — dev server at `localhost:4321`
- `npm run build` — static build to `dist/`
- `npm run preview` — serve the production build
- `npm run check` — Astro + TypeScript diagnostics (`astro check`); run after changing `.astro` or `.tsx` files

There is no test runner or linter, so there is no single-test command. `npm run check` and `npm run build` are the validation steps.

## Architecture

Static Astro site with React islands (`@astrojs/react` enabled in `astro.config.mjs`).

- `src/pages/index.astro` is the only route. It wraps content in `BaseLayout` and mounts the React island `WordCountInput` with `client:visible`.
- `src/layouts/BaseLayout.astro` owns the document shell, renders `Header`, and holds the global reset plus `body`/`main` styles (`is:global`).
- `src/components/Header.astro` (with `PenNib.astro`) is the site title/tagline; it loads Playfair Display via an `@import` in its scoped `<style>`.
- `WordCountInput.tsx` is the interactive island: a controlled form that logs the submitted number to the console, calls the optional `onSubmit` prop, and clears the input. Persistence is not implemented yet.

TypeScript extends `astro/tsconfigs/strict` (which enables `verbatimModuleSyntax`), so type-only imports must use `import { type X }`. Use React 19 types such as `SubmitEvent`; `FormEvent` is deprecated.

## Conventions

- Astro components use scoped `<style>`; React islands use a colocated CSS Module (`Component.module.css`, imported as `styles`). Don't use global CSS for islands.
- Any React component rendered from an `.astro` file needs an explicit `client:*` directive to be interactive.
- Match the existing palette and typography when adding UI:
  - Background navy `#0d1b2a`, panel `#1a2640`, text `#e2e8f0` / `#c8cfe0`
  - Gold accent `#d4aa65` (gradient `#c9a35a` → `#e8c87a`), used for borders and focus rings
  - Headings and labels use `'Playfair Display', Georgia, serif`; body text uses Inter / system-ui
- Form controls need a `<label htmlFor>`; submit through the form's `onSubmit` so Enter works.
