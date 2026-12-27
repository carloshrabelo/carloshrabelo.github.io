// @ts-check
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import cvPdf from "./integrations/cv-pdf.mjs"
import ogImages from "./integrations/og-images.mjs"

export default defineConfig({
  site: "https://carloshrabelo.dev",
  trailingSlash: "ignore",
  // Keep selector specificity identical to plain class selectors.
  scopedStyleStrategy: "where",
  // English at the root, Portuguese under /pt/ (see src/i18n/routes.ts).
  // Old URLs from when Portuguese was the default keep working.
  redirects: {
    "/en": "/",
    "/en/projects": "/projects/",
    "/projetos": "/pt/projetos/",
  },
  integrations: [
    // Keep the file names in sync with `cvPdf` in src/data/profile.ts.
    cvPdf({
      // Only in the PDF: the site's HTML never contains the number.
      phone: { href: "tel:+351934905492", text: "+351 934 905 492" },
      pages: [
        { path: "/", file: "carlos-henrique-rabelo-cv-en.pdf" },
        { path: "/pt/", file: "carlos-henrique-rabelo-cv-pt.pdf" },
      ],
    }),
    ogImages(),
    sitemap({
      filter: (page) => !page.includes("/og-card/"),
      i18n: {
        defaultLocale: "en",
        locales: { en: "en", pt: "pt-BR" },
      },
    }),
  ],
})
