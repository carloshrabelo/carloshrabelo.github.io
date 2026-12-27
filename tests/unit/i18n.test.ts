import { describe, expect, it } from "vitest"
import {
  formatMonth,
  formatPeriod,
  formatDuration,
  getLangFromUrl,
  localize,
} from "../../src/i18n/utils"
import { renderInlineMarkdown } from "../../src/lib/inline-markdown"

describe("formatMonth", () => {
  it("formats month and year per language", () => {
    expect(formatMonth("2022-10", "pt-br")).toBe("outubro 2022")
    expect(formatMonth("2022-10", "en")).toBe("October 2022")
  })
  it("shows only the year when short", () => {
    expect(formatMonth("2011-01", "en", true)).toBe("2011")
  })
  it("does not shift months across time zones", () => {
    expect(formatMonth("2013-01", "pt-br")).toBe("janeiro 2013")
  })
})

describe("formatPeriod", () => {
  it("abbreviates months when asked", () => {
    expect(formatPeriod({ start: "2024-04" }, "en", false, "short")).toBe(
      "Apr 2024 – present"
    )
  })
  it("uses 'atual' / 'present' for ongoing items", () => {
    expect(formatPeriod({ start: "2022-10" }, "pt-br")).toBe(
      "outubro 2022 – atual"
    )
    expect(formatPeriod({ start: "2022-10" }, "en")).toBe(
      "October 2022 – present"
    )
  })
  it("formats ranges", () => {
    expect(formatPeriod({ start: "2021-04", end: "2022-10" }, "en")).toBe(
      "April 2021 – October 2022"
    )
    expect(
      formatPeriod({ start: "2011-01", end: "2013-01" }, "pt-br", true)
    ).toBe("2011 – 2013")
  })
  it("formats a single date when end is null", () => {
    expect(formatPeriod({ start: "2010-01", end: null }, "pt-br", true)).toBe(
      "2010"
    )
  })
})

describe("localize", () => {
  it("falls back to Portuguese", () => {
    expect(localize({ pt: "Olá" }, "en")).toBe("Olá")
    expect(localize({ pt: "Olá", en: "Hello" }, "en")).toBe("Hello")
    expect(localize({ pt: "Olá", en: "Hello" }, "pt-br")).toBe("Olá")
  })
})

describe("getLangFromUrl", () => {
  it("reads the language from the path", () => {
    expect(getLangFromUrl(new URL("https://x.dev/pt/"))).toBe("pt-br")
    expect(getLangFromUrl(new URL("https://x.dev/pt/projetos/"))).toBe("pt-br")
    expect(getLangFromUrl(new URL("https://x.dev/"))).toBe("en")
    expect(getLangFromUrl(new URL("https://x.dev/projects/"))).toBe("en")
  })
})

describe("renderInlineMarkdown", () => {
  it("renders links that open in a new tab", () => {
    expect(renderInlineMarkdown("see [the lib](https://example.com/a).")).toBe(
      'see <a href="https://example.com/a" target="_blank" rel="noopener noreferrer">the lib</a>.'
    )
  })
  it("escapes HTML", () => {
    expect(renderInlineMarkdown('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"
    )
  })
  it("ignores non-http links", () => {
    expect(renderInlineMarkdown("[x](javascript:alert(1))")).toBe(
      "[x](javascript:alert(1))"
    )
  })
})

describe("formatDuration", () => {
  it("counts both the first and the last month", () => {
    expect(formatDuration({ start: "2022-10", end: "2023-10" }, "en")).toBe(
      "1 yr 1 mo"
    )
    expect(formatDuration({ start: "2020-04", end: "2020-10" }, "en")).toBe(
      "7 mos"
    )
    expect(formatDuration({ start: "2021-04", end: "2022-03" }, "pt-br")).toBe(
      "1 ano"
    )
    expect(formatDuration({ start: "2018-07", end: "2020-04" }, "pt-br")).toBe(
      "1 ano e 10 meses"
    )
  })
  it("runs an ongoing period until now", () => {
    const now = new Date(Date.UTC(2026, 11, 27))
    expect(formatDuration({ start: "2024-04" }, "en", now)).toBe("2 yrs 9 mos")
  })
})
