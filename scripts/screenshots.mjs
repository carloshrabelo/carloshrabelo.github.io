// Retakes the README screenshots from the production build (`npm run build`
// first): docs/screenshots/*.png and the avatar in docs/assets/.
// Usage: npm run screenshots
import { mkdir } from "node:fs/promises"
import { join, resolve } from "node:path"
import { chromium } from "@playwright/test"
import { serveStatic } from "../integrations/static-server.mjs"

const root = resolve("dist")
const out = resolve("docs/screenshots")
const shots = [
  // name, path, viewport, color scheme, full page
  ["desktop", "/", { width: 1440, height: 900 }, "light"],
  ["desktop-dark", "/", { width: 1440, height: 900 }, "dark"],
  ["desktop-projects", "/projects/", { width: 1440, height: 900 }, "light"],
  ["mobile", "/", { width: 390, height: 844 }, "light"],
  ["mobile-dark", "/", { width: 390, height: 844 }, "dark"],
  ["mobile-projects", "/projects/", { width: 390, height: 844 }, "light"],
  ["pt-desktop", "/pt/", { width: 1440, height: 900 }, "light"],
]

await mkdir(out, { recursive: true })
await mkdir(resolve("docs/assets"), { recursive: true })
const server = await serveStatic(root)
const origin = `http://127.0.0.1:${server.address().port}`
const browser = await chromium.launch()
try {
  for (const [name, path, viewport, colorScheme] of shots) {
    const page = await browser.newPage({
      viewport,
      colorScheme,
      locale: "en-US",
      reducedMotion: "reduce",
      deviceScaleFactor: 1,
    })
    await page.goto(origin + path, { waitUntil: "networkidle" })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(out, `${name}.png`) })
    console.log(`docs/screenshots/${name}.png`)
    await page.close()
  }

  // PDF preview: the first page of the printed CV.
  const print = await browser.newPage({
    viewport: { width: 794, height: 1123 },
    locale: "en-US",
  })
  await print.goto(origin + "/", { waitUntil: "networkidle" })
  await print.emulateMedia({ media: "print" })
  await print.screenshot({ path: join(out, "pdf.png") })
  console.log("docs/screenshots/pdf.png")

  // Hexagon avatar for the README header, on a transparent background.
  const avatar = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  })
  await avatar.goto(origin + "/", { waitUntil: "networkidle" })
  await avatar.addStyleTag({
    content: "*, html, body { background: transparent !important; }",
  })
  await avatar
    .locator(".vcard svg")
    .first()
    .screenshot({
      path: resolve("docs/assets/avatar.png"),
      omitBackground: true,
    })
  console.log("docs/assets/avatar.png")
} finally {
  await browser.close()
  server.close()
}
