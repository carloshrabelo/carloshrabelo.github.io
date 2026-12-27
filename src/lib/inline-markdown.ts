const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!
  )

/**
 * Renders the only Markdown syntax used in the content files — links,
 * `[text](https://…)` — and escapes everything else.
 */
export function renderInlineMarkdown(text: string): string {
  const parts: string[] = []
  const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
  let last = 0
  for (const match of text.matchAll(link)) {
    parts.push(escapeHtml(text.slice(last, match.index)))
    const [, label, href] = match
    parts.push(
      `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`
    )
    last = match.index + match[0].length
  }
  parts.push(escapeHtml(text.slice(last)))
  return parts.join("")
}
