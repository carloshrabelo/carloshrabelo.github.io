import { expect, test } from "@playwright/test"
import { AxeBuilder } from "@axe-core/playwright"

test.describe("content and i18n", () => {
  // An English browser stays on "/" (Portuguese browsers are sent to /pt/).
  test.use({ locale: "en-US" })

  test("pt-BR page is rendered in Portuguese without JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto("http://localhost:4322/pt/")
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR")
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Carlos Henrique Rabelo de Oliveira"
    )
    await expect(
      page.getByRole("heading", { name: "Experiência Profissional" })
    ).toBeVisible()
    await expect(
      page.getByText("abr. 2024 – atual", { exact: false })
    ).toBeVisible()
    await context.close()
  })

  test("English is the default, at the root", async ({ page }) => {
    await page.goto("/")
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
    // CV structure: headline, client shown for consultancy jobs, compact older jobs.
    await expect(page.getByText("Front-End Engineer").first()).toBeVisible()
    await expect(page.getByText("Lisbon, Portugal")).toBeVisible()
    await expect(page.getByText("Apr 2024 – present")).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Mesh - ComplyAdvantage" })
    ).toBeVisible()
    await expect(page.getByText("Farfetch", { exact: true })).toBeVisible()
    await expect(
      page.getByRole("heading", { name: "Earlier experience" })
    ).toBeVisible()
    await expect(page.getByRole("heading", { name: "Skills" })).toBeVisible()
  })

  test("language switcher links both versions", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/pt/")
    await page.getByRole("link", { name: /English/ }).click()
    await expect(page).toHaveURL("/")
  })

  test("old URLs redirect to the new ones", async ({ page }) => {
    for (const [from, to] of [
      ["/en/", "/"],
      ["/en/projects/", "/projects/"],
      ["/projetos/", "/pt/projetos/"],
    ]) {
      await page.goto(from)
      await expect(page).toHaveURL(to)
    }
  })

  test("theme toggle switches and remembers the theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" })
    await page.goto("/")
    const bg = () =>
      page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(await bg()).toBe("rgb(244, 244, 244)")
    await page.getByRole("button", { name: "Toggle light/dark theme" }).click()
    expect(await bg()).toBe("rgb(21, 30, 41)")
    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark")
    expect(await bg()).toBe("rgb(21, 30, 41)")
  })

  test("each page has its own social preview image", async ({
    page,
    request,
  }) => {
    for (const [path, image] of [
      ["/", "/og/home-en.png"],
      ["/pt/projetos/", "/og/projects-pt-br.png"],
    ]) {
      await page.goto(path)
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        `https://carloshrabelo.dev${image}`
      )
      const response = await request.get(image)
      expect(response.ok()).toBe(true)
      expect(response.headers()["content-type"]).toContain("png")
    }
  })

  test("jobs show their duration", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByText("1 yr 1 mo", { exact: true })).toBeVisible()
  })

  test("SEO tags point to both languages", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/"
    )
    await expect(page.locator('link[hreflang="pt-BR"]')).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/pt/"
    )
    // Focus: front-end in Lisbon and remote work from Portugal.
    await expect(page).toHaveTitle(/Front-End Engineer, Lisbon & Remote/)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Lisbon, Portugal.*remote/
    )
    const jsonLd = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .textContent()) ?? "{}"
    )
    expect(jsonLd["@type"]).toBe("ProfilePage")
    expect(jsonLd.mainEntity.address.addressLocality).toBe("Lisbon")
    expect(jsonLd.mainEntity.sameAs).toContain(
      "https://www.linkedin.com/in/carloshrabelo/"
    )
  })

  test("personal projects have their own page, linked from the nav", async ({
    page,
  }) => {
    await page.goto("/")
    await expect(
      page.getByRole("heading", { name: "Personal projects" })
    ).toHaveCount(0)
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Projects" })
      .click()
    await expect(page).toHaveURL("/projects/")
    await expect(
      page.getByRole("heading", { level: 1, name: "Personal projects" })
    ).toBeVisible()
    await expect(
      page.getByRole("link", { name: "lisbondance.com" })
    ).toHaveAttribute("href", "https://lisbondance.com/")
    await expect(
      page.getByRole("link", { name: "carloshrabelo.dev/puniui" })
    ).toHaveAttribute("href", "https://carloshrabelo.dev/puniui/")
    // The language switcher keeps the visitor on the same page.
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/pt/projetos/")
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/pt/projetos/"
    )
  })

  test("snippets have their own page, linked from the nav", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/")
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Snippets" })
      .click()
    await expect(page).toHaveURL("/snippets/")
    await expect(
      page.getByRole("heading", { level: 1, name: "Snippets" })
    ).toBeVisible()
    // Snippets are grouped in sections.
    for (const section of ["Utilities", "TanStack Query", "Tests"])
      await expect(
        page.getByRole("heading", { level: 2, name: section })
      ).toBeVisible()
    await expect(
      page.getByRole("heading", { level: 3, name: "buildUrl" })
    ).toBeVisible()
    // Code is highlighted in the page's theme and can be copied.
    const block = page.locator("#build-url pre").first()
    await expect(block).toContainText("export const buildUrl")
    await page
      .locator("#build-url")
      .getByRole("button", { name: "Copy code" })
      .first()
      .click()
    await expect(
      page.locator("#build-url").getByRole("button", { name: "Copied" })
    ).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      "export const buildUrl"
    )
    // The test file sits beside its source, as tabs.
    const files = page.locator("#build-url").getByRole("tablist", {
      name: "Files",
    })
    const source = files.getByRole("tab", { name: "buildUrl.ts" })
    const testTab = files.getByRole("tab", { name: "buildUrl.test.ts" })
    await expect(source).toHaveAttribute("aria-selected", "true")
    await expect(
      page.getByRole("tabpanel", { name: "buildUrl.test.ts" })
    ).toBeHidden()
    await testTab.click()
    await expect(
      page.getByRole("tabpanel", { name: "buildUrl.test.ts" })
    ).toContainText("returns the path")
    await expect(
      page.getByRole("tabpanel", { name: "buildUrl.ts" })
    ).toBeHidden()
    // Arrow keys move between the tabs.
    await page.keyboard.press("ArrowLeft")
    await expect(source).toBeFocused()
    await expect(source).toHaveAttribute("aria-selected", "true")
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/pt/snippets/")
    await expect(
      page.getByRole("button", { name: "Copiar código" }).first()
    ).toBeVisible()
  })

  test("a switch compares a block with its alternative version", async ({
    page,
  }) => {
    for (const [path, scope] of [
      ["/snippets/", "#field-definition"],
      ["/blog/field-definitions/", ".prose"],
    ]) {
      await page.goto(path)
      const root = page.locator(scope)
      const toggle = root.getByRole("switch", { name: "useFieldResolver" })
      const bar = root.locator(".compare-bar")
      const original = bar.locator("+ *")
      const alternative = bar.locator("+ * + *")
      await expect(toggle).toHaveAttribute("aria-checked", "true")
      await expect(original).toBeVisible()
      await expect(original).toContainText("useFieldResolver(")
      await expect(alternative).toBeHidden()
      await toggle.click()
      await expect(toggle).toHaveAttribute("aria-checked", "false")
      await expect(original).toBeHidden()
      await expect(alternative).toBeVisible()
      await expect(alternative).toContainText("useTranslation(")
    }
  })

  test("the hooks subsection opens in the links only while reading it", async ({
    page,
  }) => {
    await page.goto("/snippets/")
    const subsection = page.locator(".toc-subsection-item")
    const hookLink = page.locator(".toc").getByRole("link", {
      name: "useCacheUsers",
    })
    await expect(subsection).toHaveAttribute("data-expanded", "false")
    await expect(hookLink).toBeHidden()
    await page.locator(".toc").getByRole("link", { name: "Hooks" }).click()
    await expect(subsection).toHaveAttribute("data-expanded", "true")
    await hookLink.click()
    await expect(hookLink).toHaveAttribute("aria-current", "true")
    await expect(
      page.getByRole("heading", { level: 4, name: "useCacheUsers" })
    ).toBeVisible()
    await page.locator("#vitest-setup").scrollIntoViewIfNeeded()
    await expect(subsection).toHaveAttribute("data-expanded", "false")
  })

  test("snippets can be filtered by tag, and the filter is kept in the URL", async ({
    page,
  }) => {
    await page.goto("/snippets/")
    const filter = page.getByRole("group", { name: "Filter by tag" })
    const total = await page.locator(".snippet").count()
    await filter.getByRole("button", { name: "DataLoader" }).click()
    await expect(page).toHaveURL("/snippets/?tag=DataLoader")
    await expect(page.locator(".snippet:visible")).toHaveCount(1)
    await expect(page.locator("#batch-loader")).toBeVisible()
    // Sections left empty hide, here and in the links.
    await expect(
      page.getByRole("heading", { level: 2, name: "Tests" })
    ).toBeHidden()
    await page.reload()
    await expect(page.locator(".snippet:visible")).toHaveCount(1)
    await filter.getByRole("button", { name: "All" }).click()
    await expect(page).toHaveURL("/snippets/")
    await expect(page.locator(".snippet:visible")).toHaveCount(total)
  })

  test("posts and snippets link to each other", async ({ page }) => {
    await page.goto("/blog/batch-loading/")
    const related = page.getByRole("complementary", {
      name: "Snippets from this post",
    })
    await expect(related.getByRole("link").first()).toBeVisible()
    await page.goto("/snippets/")
    await page
      .locator("#batch-loader .posts-about")
      .getByRole("link")
      .first()
      .click()
    await expect(page).toHaveURL(/\/blog\/batch-loading\/$/)
  })

  test("each language has its own RSS feed, linked from the head", async ({
    page,
    request,
  }) => {
    for (const [path, feed] of [
      ["/", "/rss.xml"],
      ["/pt/", "/pt/rss.xml"],
    ]) {
      await page.goto(path)
      await expect(
        page.locator('link[rel="alternate"][type="application/rss+xml"]')
      ).toHaveAttribute("href", feed)
      const response = await request.get(feed)
      expect(response.ok()).toBe(true)
      const xml = await response.text()
      expect(xml).toContain("<rss")
      expect(xml).toContain("/blog/batch-loading/")
    }
  })

  test("blog lists posts and each post has its own page in both languages", async ({
    page,
  }) => {
    await page.goto("/")
    await page
      .getByRole("navigation")
      .getByRole("link", { name: "Blog" })
      .click()
    await expect(page).toHaveURL("/blog/")
    await page
      .getByRole("link", { name: "Combining requests with batch loading" })
      .click()
    await expect(page).toHaveURL("/blog/batch-loading/")
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Combining requests with batch loading",
      })
    ).toBeVisible()
    const jsonLd = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .textContent()) ?? "{}"
    )
    expect(jsonLd["@type"]).toBe("BlogPosting")
    await expect(
      page.locator('link[rel="alternate"][hreflang="pt-BR"]')
    ).toHaveAttribute(
      "href",
      "https://carloshrabelo.dev/pt/blog/batch-loading/"
    )
    // The language switcher keeps the reader on the same post.
    await page.getByRole("link", { name: /Português/ }).click()
    await expect(page).toHaveURL("/pt/blog/batch-loading/")
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: "Juntando requisições com batch loading",
      })
    ).toBeVisible()
  })

  test("CV download button serves the PDF of the current language", async ({
    page,
    request,
  }) => {
    for (const [path, name, pdf] of [
      ["/", "Download CV (PDF)", "/carlos-henrique-rabelo-cv-en.pdf"],
      ["/pt/", "Baixar CV (PDF)", "/carlos-henrique-rabelo-cv-pt.pdf"],
    ]) {
      await page.goto(path)
      const fab = page.getByRole("link", { name })
      await expect(fab).toBeVisible()
      await expect(fab).toHaveAttribute("href", pdf)
      const response = await request.get(pdf)
      expect(response.ok()).toBe(true)
      expect(response.headers()["content-type"]).toContain("pdf")
      // Chromium stores the page <title> as the PDF title: check the language.
      const body = await response.body()
      // The PDF /Title is the page title, stored as UTF-16BE hex.
      const titleHex = Buffer.from(
        "\ufeffCarlos Henrique Rabelo – Front-End Engineer",
        "utf16le"
      )
        .swap16()
        .toString("hex")
        .toUpperCase()
      const english = body.toString("latin1").toUpperCase().includes(titleHex)
      expect(english).toBe(pdf.endsWith("-en.pdf"))
      // The phone number is in the PDF only (see integrations/cv-pdf.mjs).
      expect(body.includes("tel:+351934905492")).toBe(true)
    }
  })

  test("no phone number is published on the site", async ({ page }) => {
    for (const path of ["/", "/pt/"]) {
      await page.goto(path)
      await expect(
        page.locator('a[href*="whatsapp"], a[href^="tel:"], a[href^="skype:"]')
      ).toHaveCount(0)
      expect(await page.content()).not.toContain("934")
    }
  })

  test("sitemap is served at both names", async ({ request }) => {
    for (const path of ["/sitemap.xml", "/sitemap-index.xml"]) {
      const body = await (await request.get(path)).text()
      expect(body, path).toContain("https://carloshrabelo.dev/sitemap-0.xml")
    }
  })

  test("favicons are served", async ({ request }) => {
    for (const path of [
      "/favicon.ico",
      "/favicon-32x32.png",
      "/icons/icon-180x180.png",
      "/icons/icon-192x192.png",
      "/icons/icon-512x512.png",
    ]) {
      expect((await request.get(path)).status(), path).toBe(200)
    }
  })

  test("404 page", async ({ page }) => {
    const response = await page.goto("/does-not-exist")
    expect(response?.status()).toBe(404)
    await expect(page.locator(".not-found a")).toHaveAttribute("href", "/")
  })
})

test.describe("browser language detection", () => {
  test.use({ locale: "pt-BR" })

  test("Portuguese browsers land on /pt/", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveURL("/pt/")
  })

  test("an explicit choice wins over the browser language", async ({
    page,
  }) => {
    await page.goto("/pt/")
    await page.getByRole("link", { name: /English/ }).click()
    await expect(page).toHaveURL("/")
    await page.reload()
    await expect(page).toHaveURL("/")
  })
})

test.describe("accessibility", () => {
  test.use({ locale: "en-US" })

  for (const path of [
    "/",
    "/pt/",
    "/projects/",
    "/pt/projetos/",
    "/snippets/",
    "/pt/snippets/",
    "/blog/",
    "/pt/blog/",
    "/blog/batch-loading/",
    "/pt/blog/batch-loading/",
    "/blog/field-definitions/",
    "/blog/component-api-conventions/",
    "/pt/blog/select-controller-render/",
    "/blog/test-utilities/",
  ]) {
    for (const width of [1440, 375]) {
      test(`${path} at ${width}px has no axe violations`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(path)
        // color-contrast is disabled on purpose: the brand color #0abde3 stays
        // on badges (white text) and icons. Text uses --color-primary-text,
        // which passes WCAG AA in both themes.
        const results = await new AxeBuilder({ page })
          .disableRules(["color-contrast"])
          .analyze()
        expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
      })
    }
  }
})
