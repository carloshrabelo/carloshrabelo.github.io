import { profile } from "../data/profile"
import { getPosts, postPaths, postSlug } from "../lib/posts"
import type { Lang } from "../i18n/ui"

const escape = (text: string) =>
  text.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** RSS 2.0 feed of one language's posts, newest first. */
export async function feed(lang: Lang, site: URL | undefined) {
  const posts = await getPosts(lang)
  const home = new URL(lang === "en" ? "/blog/" : "/pt/blog/", site).href
  const items = posts
    .map((post) => {
      const url = new URL(postPaths(postSlug(post))[lang], site).href
      return `<item><title>${escape(post.data.title)}</title><link>${url}</link><guid>${url}</guid><description>${escape(post.data.description)}</description><pubDate>${post.data.date.toUTCString()}</pubDate>${post.data.tags.map((tag) => `<category>${escape(tag)}</category>`).join("")}</item>`
    })
    .join("")
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(`${profile.name} · Blog`)}</title><link>${home}</link><description>${escape(lang === "en" ? "Technical approaches I use, and why." : "Abordagens técnicas que uso, e por quê.")}</description><language>${lang === "en" ? "en" : "pt-BR"}</language>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } }
  )
}
