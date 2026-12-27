// @ts-check
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"
import cvPdf from "./integrations/cv-pdf.mjs"
import ogImages from "./integrations/og-images.mjs"
import { routes } from "./src/i18n/routes.ts"

export default defineConfig({
  site: "https://carloshrabelo.dev",
  trailingSlash: "ignore",
  // Keep selector specificity identical to plain class selectors.
  scopedStyleStrategy: "where",
  // Code blocks carry both themes; src/styles picks one with light-dark().
  markdown: {
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
    },
  },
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
      // Each page lists its other-language versions, including pages whose
      // paths differ between languages (/projects/ and /pt/projetos/).
      serialize(item) {
        const path = new URL(item.url).pathname
        const post = path.match(/^(?:\/pt)?\/blog\/([^/]+)\/$/)
        const pair = post
          ? { en: `/blog/${post[1]}/`, "pt-br": `/pt/blog/${post[1]}/` }
          : Object.values(routes).find(
              (p) => p.en === path || p["pt-br"] === path
            )
        if (pair)
          item.links = [
            {
              lang: "en",
              url: new URL(pair.en, "https://carloshrabelo.dev").href,
            },
            {
              lang: "pt-BR",
              url: new URL(pair["pt-br"], "https://carloshrabelo.dev").href,
            },
          ]
        return item
      },
    }),
  ],
})
