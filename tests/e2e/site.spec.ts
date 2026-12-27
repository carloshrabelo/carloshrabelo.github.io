import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.describe("content and i18n", () => {
  test.use({ locale: "pt-BR" })

  test("pt-BR page is rendered in Portuguese without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto("http://localhost:4321/")
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Carlos Henrique Rabelo de Oliveira"
    )
    await expect(
      page.getByRole("heading", { name: "Experiência Profissional" })
    ).toBeVisible()
    await expect(
      page.getByText("Outubro 2022 - Atual", { exact: false })
    ).toBeVisible()
    await context.close()
  })

  test("English page has translated content", async ({ page }) => {
    await page.goto("/en/")
    await expect(page.locator("html")).toHaveAttribute("lang", "en")
    await expect(
      page.getByRole("heading", { name: "Professional experience" })
    ).toBeVisible()
    await expect(
      page.getByText("Maintenance and evolution of legacy systems.")
    ).toBeVisible()
    await expect(
      page.getByText("Manutenção e evolução de sistemas legados.")
    ).toHaveCount(0)
  })

  test("language switcher links both versions", async ({ page }) => {
    await page.goto("/en/")
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/")
    await page.getByRole("link", { name: /English/ }).click()
    await expect(page).toHaveURL("/en/")
  })

  test("SEO tags point to both languages", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/"
    )
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/en/"
    )
    await expect(
      page.locator('script[type="application/ld+json"]')
    ).toHaveCount(1)
  })

  test("404 page", async ({ page }) => {
    const response = await page.goto("/does-not-exist")
    expect(response?.status()).toBe(404)
    await expect(
      page.getByRole("link", { name: "Voltar para o currículo" })
    ).toHaveAttribute("href", "/")
  })
})

test.describe("browser language detection", () => {
  test.use({ locale: "en-US" })

  test("English browsers land on /en/", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/en/")
  })

  test("an explicit choice wins over the browser language", async ({
    page,
  }) => {
    await page.goto("/en/")
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/")
    await page.reload()
    await expect(page).toHaveURL("/")
  })
})

test.describe("accessibility", () => {
  test.use({ locale: "pt-BR" })

  for (const path of ["/", "/en/"]) {
    for (const width of [1440, 375]) {
      test(`${path} at ${width}px has no axe violations`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        // color-contrast is disabled on purpose: the palette (#0abde3 accents and
        // badges, #c8d6e5 on #576574 in the nav) is kept identical to the
        // original design. See TODO.md before re-enabling it.
        const results = await new AxeBuilder({ page })
          .disableRules(["color-contrast"])
          .analyze()
        expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
      })
    }
  }
})
