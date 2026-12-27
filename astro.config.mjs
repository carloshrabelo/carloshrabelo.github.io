// @ts-check
import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"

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
    sitemap({
      i18n: {
        defaultLocale: "pt-br",
        locales: { "pt-br": "pt-BR", en: "en" },
      },
    }),
  ],
})
