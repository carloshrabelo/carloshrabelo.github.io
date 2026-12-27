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
