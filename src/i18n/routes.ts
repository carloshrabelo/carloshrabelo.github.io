import type { Lang } from "./ui"

/** Every page of the site, with its URL in each language. */
export const routes = {
  home: { "pt-br": "/", en: "/en/" },
  projects: { "pt-br": "/projetos/", en: "/en/projects/" },
} as const satisfies Record<string, Record<Lang, string>>

export type PageKey = keyof typeof routes
