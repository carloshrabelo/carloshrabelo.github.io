---
title: "Lisbon Dance: a social dance calendar with no backend"
description: "How lisbondance.com gathers Lisbon's dance calendars into an installable, fast and indexable app, with only GitHub Pages, GitHub Actions and the Google Calendar API."
date: 2026-11-17
tags: [React, PWA, SEO, Projects]
---

There's social dancing in Lisbon almost every night: salsa, bachata, kizomba, forró, zouk, tango, swing. The information exists, but it's spread across Google calendars, groups and profiles. [lisbondance.com](https://lisbondance.com/) brings it all into a day-by-day calendar, with style filters, a map and offline support, in partnership with [Pas de Deux](https://pasdedeux.pt/).

The constraint that shaped the project: **no server to maintain**. The site is static on GitHub Pages, and the rest is done by GitHub Actions and the browser.

## Where the events come from

Events come from public Google calendars, read through the API. The main one follows an agreed title format (style, name, price); the others, like the tango and traditional dance ones, each have an adapter that converts the event to that format. The app only knows one kind of event, and a new calendar is a new adapter.

## Fast with no server: cache layers

Waiting for the Google API to show the calendar would make the first screen slow. The answer was layered _stale-while-revalidate_, from the fastest to the freshest:

| Layer                     | Freshness     | What for                                     |
| ------------------------- | ------------- | -------------------------------------------- |
| Deploy HTML               | daily         | the first window of events ships in the HTML |
| Cache saved on the device | last visit    | opening offline or coming back               |
| SWR files                 | up to 2 hours | data fresher than the HTML, before the API   |
| Google Calendar API       | live          | revalidation                                 |
| Deploy cache              | daily         | fallback when the API fails                  |

Two Actions keep this going. One runs every night: it updates events, venues and promoters and rebuilds the site, with a static page per event and the sitemap. The other runs every two hours and publishes the next 15 days as small files on an orphan branch, with a single commit replaced each time so the history doesn't grow. The app shows what it has at once and swaps it if the API brings something different.

## The first screen

Even with the data in the HTML, the site opened as text and then "flashed" when React mounted. The build now records a snapshot of the rendered app (`scripts/snapshot.ts`), and each page asks up front for the code and fonts it needs. The first screen already looks like the app.

## Found by people searching

"Lisbon dance" worked in search, but "bachata in Lisbon" didn't. Each style got its own address (`/bachata/`, `/zouk/`…), which is the same calendar with the filter applied, and each page exists in Portuguese and English (`/en/`), with hreflang in the sitemap. Google indexes one version per address and doesn't switch language by browser, so redirecting to `/` with the filter would take the page out of search.

Structured data came along: `WebSite`, `Organization`, `BreadcrumbList`, an `ItemList` per style and a `DanceEvent` per event, plus Open Graph per page and language.

## An app, not just a site

- **Installable PWA** that opens offline with the latest events and updates on every deploy. The service worker lets files like `sitemap.xml` and `robots.txt` through to the server; before, with the app installed, the sitemap opened the not-found page.
- **Add to calendar** without signing in, and change alerts (time, venue, cancellation) for added events, stored on the device.
- **Export** the day or the week as an image or text, to share in groups.
- **Cookieless analytics**, with only clicks marked by `data-track`. An e2e test fails if a button shows up without one, so nothing new goes unmeasured by accident.

## The UI became a library

The components born here (3D buttons, rounded corners, style chips) became [PuniUI](/blog/puniui/). The app now uses the library: the 404, the error page and the empty states come from the `Result` and `Empty` components, and native controls were swapped for PuniUI's.

## Stack

React 19, TypeScript 7, Vite 8, React Router 8, TanStack Query 5 (with the cache persisted for offline), Zustand 5, Tailwind CSS 4, Leaflet, Workbox, Vitest and Playwright with axe. The code is open at [github.com/carloshrabelo/lisbon-social-dances](https://github.com/carloshrabelo/lisbon-social-dances).
