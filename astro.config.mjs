// @ts-check
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import cvPdf from "./integrations/cv-pdf.mjs"

export default defineConfig({
  site: "https://carloshrabelo.dev",
  trailingSlash: "ignore",
  // Keep selector specificity identical to plain class selectors.
  scopedStyleStrategy: "where",
  i18n: {
    locales: ["pt-br", "en"],
    defaultLocale: "pt-br",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    // Keep the file names in sync with `cvPdf` in src/data/profile.ts.
    cvPdf({
      pages: [
        { path: "/", file: "carlos-henrique-rabelo-cv-pt.pdf" },
        { path: "/en/", file: "carlos-henrique-rabelo-cv-en.pdf" },
      ],
    }),
    sitemap({
      i18n: {
        defaultLocale: "pt-br",
        locales: { "pt-br": "pt-BR", en: "en" },
      },
    }),
  ],
})
