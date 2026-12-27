import type { Lang } from "./ui"

/** Every page of the site, with its URL in each language. */
export const routes = {
  home: { en: "/", "pt-br": "/pt/" },
  projects: { en: "/projects/", "pt-br": "/pt/projetos/" },
} as const satisfies Record<string, Record<Lang, string>>

export type PageKey = keyof typeof routes
