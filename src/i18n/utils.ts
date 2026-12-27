import { defaultLang, languages, ui, type Lang, type UIKey } from "./ui"

/** Language from the URL path: "/pt/…" → "pt-br", anything else → default. */
export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split("/")
  return first === "pt" ? "pt-br" : defaultLang
}

export function useTranslations(lang: Lang) {
  return (key: UIKey): string => ui[lang][key] ?? ui[defaultLang][key]
}

/** Pick the language's version of a localized field, falling back to Portuguese. */
export function localize<T>(value: { pt: T; en?: T }, lang: Lang): T
export function localize<T>(
  value: { pt: T; en?: T } | undefined,
  lang: Lang
): T | undefined
export function localize<T>(
  value: { pt: T; en?: T } | undefined,
  lang: Lang
): T | undefined {
  if (!value) return undefined
  return lang === "en" ? (value.en ?? value.pt) : value.pt
}

/**
 * Formats a "YYYY-MM" date as "outubro 2022" / "October 2022",
 * or only the year when `short` is set. Capitalization is done in CSS.
 */
export function formatMonth(
  date: string,
  lang: Lang,
  short = false,
  monthStyle: "long" | "short" = "long"
): string {
  const [year, month] = date.split("-").map(Number)
  if (short) return String(year)
  const monthName = new Intl.DateTimeFormat(languages[lang].htmlLang, {
    month: monthStyle,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)))
  return `${monthName} ${year}`
}

/**
 * "outubro 2022 - atual", "abril 2021 - outubro 2022", or a single date
 * when the item is not a range (`end === null`).
 */
export function formatPeriod(
  { start, end }: { start: string; end?: string | null },
  lang: Lang,
  short = false,
  monthStyle: "long" | "short" = "long"
): string {
  const from = formatMonth(start, lang, short, monthStyle)
  if (end === null) return from
  const to = end
    ? formatMonth(end, lang, short, monthStyle)
    : useTranslations(lang)("present")
  return `${from} – ${to}`
}

/** Months since year 0 for a "YYYY-MM" date. */
function toMonths(date: string): number {
  const [year, month] = date.split("-").map(Number)
  return year * 12 + month - 1
}

/**
 * Length of a period, counting both the first and the last month (as LinkedIn
 * does): "1 yr 8 mos" / "1 ano e 8 meses". An ongoing period (no end) runs
 * until `now`: the build date, or CV_NOW (e.g. "2026-12-01") so test builds
 * and their visual snapshots do not change every month.
 */
export function formatDuration(
  { start, end }: { start: string; end?: string | null },
  lang: Lang,
  now: Date = buildDate()
): string {
  const last = end
    ? toMonths(end)
    : now.getUTCFullYear() * 12 + now.getUTCMonth()
  const total = Math.max(1, last - toMonths(start) + 1)
  const years = Math.floor(total / 12)
  const months = total % 12
  const words =
    lang === "en"
      ? { y: ["yr", "yrs"], m: ["mo", "mos"], and: " " }
      : { y: ["ano", "anos"], m: ["mês", "meses"], and: " e " }
  const parts = [
    years > 0 && `${years} ${words.y[years > 1 ? 1 : 0]}`,
    months > 0 && `${months} ${words.m[months > 1 ? 1 : 0]}`,
  ].filter(Boolean)
  return parts.join(words.and)
}

function buildDate(): Date {
  const fixed = typeof process !== "undefined" ? process.env.CV_NOW : undefined
  return fixed ? new Date(fixed) : new Date()
}
