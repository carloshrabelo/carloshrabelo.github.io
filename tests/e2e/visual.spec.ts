import { expect, test } from "@playwright/test"

/**
 * Visual regression. The first snapshots (December 2026 migration) were
 * checked against the old Gatsby site: ≤0.06% differing pixels in pt-BR.
 * Snapshots are kept per platform: darwin (`npm run test:e2e:update`) and
 * linux, recorded in the CI image (`npm run test:visual:linux -- --update-snapshots`).
 */
const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 1024, height: 768 },
  mobile: { width: 375, height: 812 },
}
const pages = {
  pt: "/pt/",
  en: "/",
  "projects-pt": "/pt/projetos/",
  "projects-en": "/projects/",
}

test.use({ locale: "en-US" })

for (const [lang, path] of Object.entries(pages)) {
  for (const [name, viewport] of Object.entries(viewports)) {
    test(`${lang} ${name} @visual`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto(path)
      await expect(page).toHaveScreenshot(`${lang}-${name}.png`, {
        fullPage: true,
      })
    })
  }

  test(`${lang} print @visual`, async ({ page }) => {
    await page.setViewportSize({ width: 794, height: 1123 }) // A4 @ 96 dpi
    await page.emulateMedia({ media: "print" })
    await page.goto(path)
    await expect(page).toHaveScreenshot(`${lang}-print.png`, { fullPage: true })
  })
}
