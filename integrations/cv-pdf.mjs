// Astro integration that prints the CV pages to PDF with headless Chromium,
// using the site's own print styles.
//  - `astro build`: writes the PDFs into the output folder.
//  - `astro dev`:   serves the PDF paths on the fly from the live dev pages.
import { createServer } from "node:http"
import { readFile, writeFile } from "node:fs/promises"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"

/** @param {{ pages: { path: string, file: string }[] }} options */
export default function cvPdf({ pages }) {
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
            const [pdf] = await printPdfs(origin, [entry])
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
            pages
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

async function printPdfs(origin, pages) {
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
      await page.goto(origin + path, { waitUntil: "networkidle" })
      pdfs.push(await page.pdf({ format: "A4", printBackground: true }))
      await page.close()
    }
    return pdfs
  } finally {
    await browser.close()
  }
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
}

/** Minimal static file server for the build output (no extra dependency). */
async function serveStatic(root) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost")
    let file = normalize(join(root, decodeURIComponent(url.pathname)))
    if (!file.startsWith(root)) return res.writeHead(403).end()
    if (file.endsWith("/")) file += "index.html"
    try {
      const body = await readFile(file)
      res.writeHead(200, {
        "content-type": types[extname(file)] ?? "application/octet-stream",
      })
      res.end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  return server
}
