import type { Post } from "./posts"

const SNIPPET_LINK = /\/snippets\/#([\w-]+)/g

/** The snippets a post links to in its text, in order, without repeats. */
export const linkedSnippets = (post: Post): string[] => [
  ...new Set(
    [...(post.body ?? "").matchAll(SNIPPET_LINK)].map((match) => match[1])
  ),
]
