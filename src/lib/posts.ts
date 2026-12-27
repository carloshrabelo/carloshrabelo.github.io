import { getCollection, type CollectionEntry } from "astro:content"
import type { Lang } from "../i18n/ui"

export type Post = CollectionEntry<"posts">

const folder = (lang: Lang) => (lang === "en" ? "en" : "pt")

/** "pt/batch-loading" → "batch-loading" */
export const postSlug = (post: Post) => post.id.split("/").slice(1).join("/")

export const postPaths = (slug: string): Record<Lang, string> => ({
  en: `/blog/${slug}/`,
  "pt-br": `/pt/blog/${slug}/`,
})

/** Posts of one language, newest first. Only posts written in both languages are published. */
export async function getPosts(lang: Lang): Promise<Post[]> {
  const all = await getCollection("posts")
  const slugsIn = (code: string) =>
    new Set(all.filter((post) => post.id.startsWith(`${code}/`)).map(postSlug))
  const pt = slugsIn("pt")
  const en = slugsIn("en")
  return all
    .filter((post) => post.id.startsWith(`${folder(lang)}/`))
    .filter((post) => pt.has(postSlug(post)) && en.has(postSlug(post)))
    .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export const formatPostDate = (date: Date, lang: Lang) =>
  date.toLocaleDateString(lang === "en" ? "en-GB" : "pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
