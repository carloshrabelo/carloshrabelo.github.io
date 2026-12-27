---
title: "PuniUI: the component library born from an app"
description: "How lisbondance.com's components became PuniUI, a theme and components in the shadcn/ui style, with Storybook docs, accessibility tested on every story and docs readable by AI tools."
date: 2026-12-22
tags: [React, Design System, Accessibility, Projects]
---

[Lisbon Dance](/blog/lisbon-dance/) had a look of its own: raised buttons that sink when tapped, very rounded corners, Nunito for text and Fredoka for headings. Over time, the app's components (button, style chips, calendar, drawer, tabs) were being copied between screens. Instead of copying on, I split them into a library: [PuniUI](https://carloshrabelo.dev/puniui/).

The name comes from _puni_ (ぷに), something soft and squishy to the touch, which fits a friendly interface.

## In the shadcn/ui style

PuniUI isn't a sealed package: it follows the shadcn/ui idea, where components are code the project copies and can change. The theme is shadcn/ui tokens on top of Tailwind CSS 4, so changing a colour, radius or font means changing variables, not rewriting components. The app itself gets the components through a script (`pnpm sync:puniui`) that copies the current version and records which one it is.

## The docs are the product

The docs live in a published Storybook, organised by function: Actions, Inputs, Data display, Feedback, Overlays, Navigation, Layout. Someone looking for a component thinks about what it does, not about atoms or molecules. Coverage uses MUI and Ant Design as the reference for which components a complete library needs, without copying implementation or content.

Every component page follows the same template, with usage, variations, accessibility and API sections, and a status in the header and the sidebar (_Proposed_, _Beta_, _Done_). A script, `pnpm check:pages`, fails CI if a page lacks the sections or the status. A new component enters as Beta: its API may still change, and the status tells users so.

## One name per concept

Props follow a single rule: the same concept has the same name on every component. States use the HTML attribute's name (`disabled`, `open`, `selected`), values come in `value` and `defaultValue` pairs, callbacks are `on*` with the value first, and every component spreads HTML attributes and accepts `className`. Someone who knows one component can guess the next one's props, and a person (or an AI) writing a new component has a rule to follow instead of copying the nearest neighbour.

Chip and Tag, for example, were split by that logic: Chip is for what you click, toggle or close; Tag shows a value (a price, a duration) that can't be pressed.

## Mobile first and accessible by default

- **Mobile first:** a whole-project review at 375px and 320px brought pages with overflow down from over a hundred to a handful, and Checkbox and Radio touch targets grew to 40px.
- **axe on every story:** CI runs axe on the 400+ stories, in light and dark themes, and blocks the merge on any violation.
- **Reduced motion:** animations (drawer, accordion, bottom navigation) respect `prefers-reduced-motion`.
- **Tests:** Vitest and Testing Library on components, oxlint and knip, and a size report per component.

## Docs for AI tools

The build generates an `llms.txt` and an `llms-full.txt` with the docs as text, and the repository ships a Claude Code skill. An assistant building a screen with PuniUI reads the same prop and accessibility rules a person would, instead of guessing from the implementation.

## What's left

PuniUI isn't distributed yet: the next step is a shadcn/ui registry (and maybe an npm package) and criteria for promoting pages from Beta to Done, such as a stable API, an accessibility section, a keyboard test and a mobile check. It already runs in production on lisbondance.com, which is the best test a library can get.

Docs: [carloshrabelo.dev/puniui](https://carloshrabelo.dev/puniui/) · Code: [github.com/carloshrabelo/puniui](https://github.com/carloshrabelo/puniui)
