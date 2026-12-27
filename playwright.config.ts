import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Screenshots depend on the fonts installed on the machine (the font stack
  // falls back to Arial), so snapshots are kept per platform.
  snapshotPathTemplate: "{testDir}/__screenshots__/{platform}/{arg}{ext}",
  expect: {
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled" },
  },
  use: {
    baseURL: "http://localhost:4322",
    serviceWorkers: "block",
    reducedMotion: "reduce",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command:
      "CV_NOW=2026-12-01 npm run build && npm run preview -- --port 4322 --ignore-lock",
    url: "http://localhost:4322",
    // A dedicated port, so an `astro dev` server on 4321 is never picked up
    // (the dev server does not have the generated PDFs).
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
