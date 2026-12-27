// Astro integration that turns the /og-card/<slug>/ pages into
// /og/<slug>.png social preview images (1200×630) with headless Chromium,
// then removes the HTML cards from the output.
import { mkdir, readdir, rm } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { serveStatic } from "./static-server.mjs"

export default function ogImages() {
  return {
    name: "og-images",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir)
        const cards = join(out, "og-card")
        const slugs = await readdir(cards)
        await mkdir(join(out, "og"), { recursive: true })
        const server = await serveStatic(out)
        const { chromium } = await import("@playwright/test")
        const browser = await chromium.launch()
        try {
          const page = await browser.newPage({
            viewport: { width: 1200, height: 630 },
          })
          const origin = `http://127.0.0.1:${server.address().port}`
          for (const slug of slugs) {
            await page.goto(`${origin}/og-card/${slug}/`, {
              waitUntil: "networkidle",
            })
            await page.evaluate(() => document.fonts.ready)
            await page.screenshot({ path: join(out, "og", `${slug}.png`) })
            logger.info(`og/${slug}.png`)
          }
        } finally {
          await browser.close()
          server.close()
        }
        await rm(cards, { recursive: true })
      },
    },
  }
}
