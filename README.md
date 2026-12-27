<p align="center">
  <img src="docs/assets/avatar.png" alt="Carlos Henrique Rabelo de Oliveira" width="140" />
</p>

<h1 align="center">carloshrabelo.dev</h1>

<p align="center">
  Personal site and CV of Carlos Henrique Rabelo de Oliveira, Front-End Engineer in Lisbon: a static Astro site in English and Portuguese, with a printable one-page PDF CV generated at build time.
  <br />
  <a href="https://carloshrabelo.dev/"><strong>carloshrabelo.dev</strong></a>
</p>

<p align="center">
  <a href="https://github.com/carloshrabelo/carloshrabelo.github.io/actions/workflows/deploy.yml"><img alt="Deploy" src="https://github.com/carloshrabelo/carloshrabelo.github.io/actions/workflows/deploy.yml/badge.svg?branch=main" /></a>
  <a href="https://github.com/carloshrabelo/carloshrabelo.github.io/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/carloshrabelo/carloshrabelo.github.io/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Astro 7" src="https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-e2e_%2B_visual-2EAD33?logo=playwright&logoColor=white" />
  <img alt="Vitest 5" src="https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white" />
  <img alt="oxlint and oxfmt" src="https://img.shields.io/badge/oxlint_%2B_oxfmt-oxc-00A4E4" />
  <img alt="Node 22" src="https://img.shields.io/badge/Node-22-5FA04E?logo=nodedotjs&logoColor=white" />
  <img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub_Pages-deployed-222?logo=github&logoColor=white" />
</p>

---

## Screenshots

### Desktop

| CV                                                                                                                     | Dark theme                                                            | Personal projects                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| ![CV page in English with the sidebar, experience on the left and projects on the right](docs/screenshots/desktop.png) | ![The same page in the dark theme](docs/screenshots/desktop-dark.png) | ![Personal projects page with Lisbon Dance and PuniUI cards](docs/screenshots/desktop-projects.png) |

### Mobile

| CV                                                                      | Dark theme                                                          | Personal projects                                                    |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![CV on mobile with the bottom navigation](docs/screenshots/mobile.png) | ![CV on mobile in the dark theme](docs/screenshots/mobile-dark.png) | ![Personal projects on mobile](docs/screenshots/mobile-projects.png) |

### PDF and Portuguese

| One-page PDF CV                                           | Portuguese version (`/pt/`)                               |
| --------------------------------------------------------- | --------------------------------------------------------- |
| ![First page of the printed CV](docs/screenshots/pdf.png) | ![CV page in Portuguese](docs/screenshots/pt-desktop.png) |

## Features

- **CV** with experience (role, dates, duration, company, client and city), projects, grouped skills, languages and education. Jobs before 2018 are listed in a compact block.
- **Personal projects** page with screenshots (AVIF/WebP), links to the live site and the code, and the stack of each project.
- **English and Portuguese**: English at `/` and `/projects/`, Portuguese at `/pt/` and `/pt/projetos/`. Browsers in Portuguese are sent to `/pt/` unless the visitor picked a language; old URLs (`/en/`, `/en/projects/`, `/projetos/`) redirect.
- **PDF CV** in both languages, printed by headless Chromium from the site's own print styles at build time (and on the fly in `npm run dev`), served through a floating download button.
- **Light and dark theme**: follows the system, with a toggle in the top bar; the choice is saved on the device and applied before the first paint.
- **Social previews**: one Open Graph image per page and language, generated at build time.
- **Page transitions**: cross-document View Transitions in CSS, off with reduced motion.
- **SEO**: canonical and `hreflang` links, Open Graph and Twitter cards, JSON-LD `Person`, sitemap with both languages.
- **Fast and light**: static HTML, self-hosted variable font, optimized images and about 1 KB of inline JavaScript (theme and language choice).

## Stack

Astro 7 (static output, content collections in YAML validated with Zod) · TypeScript 7 (type-checks `.astro` files with `@astrojs/ts-content-mapper`) · plain CSS with design tokens (`light-dark()`) · Nunito Sans (self-hosted) · `astro:assets` for images · Playwright (PDF, Open Graph images, e2e, accessibility with axe and visual regression) · Vitest · oxlint · oxfmt · GitHub Actions and GitHub Pages.

## Running locally

Requirements: Node 22 (`nvm use`) and npm. Chromium prints the PDF and the social images, so install it once:

```bash
npm install
npx playwright install chromium
npm run dev
```

### Scripts

| Command                                   | What it does                                                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                             | Development server at `http://localhost:4321` (the PDFs are printed on request).                                  |
| `npm run build`                           | Static site, PDF CVs and Open Graph images in `dist/`.                                                            |
| `npm run preview`                         | Serves `dist/` locally.                                                                                           |
| `npm run check`                           | Type check: `astro sync` then `tsc` (TypeScript 7), including `.astro` files and the content schemas.             |
| `npm run lint`                            | oxlint.                                                                                                           |
| `npm run format` / `npm run format:check` | oxfmt / only checks, as in CI.                                                                                    |
| `npm test`                                | Unit tests (Vitest): dates, durations, i18n helpers, inline Markdown.                                             |
| `npm run test:e2e`                        | End-to-end tests (Playwright): content, i18n, redirects, PDF download, accessibility (axe) and visual regression. |
| `npm run test:e2e:update`                 | Records the macOS visual snapshots again after an intended change.                                                |
| `npm run test:visual:linux`               | Visual tests in the Linux Playwright image used by CI (Docker); add `-- --update-snapshots` to record them.       |
| `npm run screenshots`                     | Retakes the README screenshots from `dist/` (run `npm run build` first).                                          |
| `npm run icons`                           | Regenerates the favicons and app icons in `public/` from `src/assets/icon.png`.                                   |

## Editing the content

The CV lives in YAML files, one per item, validated at build time:

| Folder                           | Content                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `src/content/experience/`        | Jobs: role, company, optional client and city, dates, bullets and technologies. |
| `src/content/projects/`          | Professional projects shown on the CV.                                          |
| `src/content/personal-projects/` | Personal projects, with a screenshot in `src/assets/projects/`.                 |
| `src/content/education/`         | Education and courses.                                                          |
| `src/data/`                      | Profile, contacts, languages and skill groups.                                  |
| `src/i18n/ui.ts`                 | Interface text in both languages.                                               |

Every text has a Portuguese (`pt`) and an optional English (`en`) version. More details in [CONTRIBUTING.md](CONTRIBUTING.md) (in Portuguese).

## Structure

```
src/
  content/       CV data (YAML) and content.config.ts schemas
  data/          profile, contacts, languages, skills
  i18n/          interface text, routes per language, date helpers
  components/    .astro components (CV, projects page, theme toggle, PDF button…)
  layouts/       base layout (SEO, top bar, sidebar, navigation)
  pages/         / and /pt/ (CV), /projects/ and /pt/projetos/, 404, og-card/ (social images)
  styles/        design tokens and global styles
integrations/    Astro integrations: PDF CV, Open Graph images, shared static server
scripts/         README screenshots, Linux visual tests
tests/
  unit/          Vitest
  e2e/           Playwright (+ visual snapshots per platform in __screenshots__/)
docs/            README screenshots and assets
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: checks, build (with the PDFs and social images) and publish to GitHub Pages at [carloshrabelo.dev](https://carloshrabelo.dev/). Other branches and pull requests run `.github/workflows/ci.yml`: lint, format, type check, unit tests, end-to-end and accessibility tests, and the visual regression tests inside the Playwright image.

## License

MIT
