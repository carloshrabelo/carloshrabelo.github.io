// Astro integration that prints the CV pages to PDF with headless Chromium,
// using the site's own print styles.
//  - `astro build`: writes the PDFs into the output folder.
//  - `astro dev`:   serves the PDF paths on the fly from the live dev pages.
import { writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { serveStatic } from "./static-server.mjs"

/**
 * @param {{
 *   pages: { path: string, file: string }[],
 *   phone?: { href: string, text: string },
 * }} options
 */
export default function cvPdf({ pages, phone }) {
  return {
    name: "cv-pdf",
    hooks: {
      "astro:server:setup": ({ server, logger }) => {
        server.middlewares.use((req, res, next) => {
          servePdf(req, res, next).catch(next)
        })
        async function servePdf(req, res, next) {
          const pathname = new URL(req.url ?? "/", "http://localhost").pathname
          const entry = pages.find(({ file }) => pathname === `/${file}`)
          if (!entry) return next()
          try {
            const origin = `http://${req.headers.host}`
            const [pdf] = await printPdfs(origin, [entry], phone)
            res.writeHead(200, { "content-type": "application/pdf" })
            res.end(pdf)
          } catch (error) {
            logger.error(`Could not print ${entry.file}: ${error}`)
            next(error)
          }
        }
      },

      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir)
        const server = await serveStatic(out)
        try {
          const pdfs = await printPdfs(
            `http://127.0.0.1:${server.address().port}`,
            pages,
            phone
          )
          for (const [index, { file }] of pages.entries()) {
            await writeFile(join(out, file), pdfs[index])
            logger.info(file)
          }
        } finally {
          server.close()
        }
      },
    },
  }
}

async function printPdfs(origin, pages, phone) {
  const { chromium } = await import("@playwright/test")
  const browser = await chromium.launch()
  try {
    const pdfs = []
    for (const { path } of pages) {
      // An English browser locale keeps the language auto-detection on "/".
      const page = await browser.newPage({
        locale: "en-US",
        reducedMotion: "reduce",
      })
      // Count as an explicit English choice, so the browser-language redirect
      // on "/" (see BaseLayout) can never send the printer to /pt/.
      await page.addInitScript(() => localStorage.setItem("lang", "en"))
      await page.goto(origin + path, { waitUntil: "networkidle" })
      if (phone) {
        await page.evaluate(({ href, text }) => {
          const template = document.querySelector("template[data-print-phone]")
          if (!template) return
          const contact = template.content.cloneNode(true)
          contact.querySelector("a").href = href
          contact.querySelector("[data-text]").textContent = text
          template.replaceWith(contact)
        }, phone)
      }
      pdfs.push(await page.pdf({ format: "A4", printBackground: true }))
      await page.close()
    }
    return pdfs
  } finally {
    await browser.close()
  }
}
