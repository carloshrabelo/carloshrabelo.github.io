import "../styles/compare.css"

/**
 * A `<details class="compare">` right after a code block holds another way
 * to write it. It becomes a switch over the block: on shows the original
 * (named by the summary), off shows the alternative in its place.
 */
export function setupCompare(root: ParentNode = document) {
  for (const details of root.querySelectorAll<HTMLDetailsElement>(
    "details.compare"
  )) {
    const original = details.previousElementSibling as HTMLElement | null
    const alternative = details.querySelector<HTMLElement>(".pre-wrap, pre")
    if (!original?.matches(".pre-wrap, pre") || !alternative) continue

    const name = details.querySelector("summary")?.textContent?.trim() ?? ""
    const button = document.createElement("button")
    button.type = "button"
    button.className = "compare-switch"
    button.setAttribute("role", "switch")
    button.innerHTML = '<span class="compare-track" aria-hidden="true"></span>'
    const label = document.createElement("span")
    label.className = "compare-name"
    label.textContent = name
    button.append(label)

    const set = (on: boolean) => {
      button.setAttribute("aria-checked", String(on))
      original.hidden = !on
      alternative.hidden = on
    }
    button.addEventListener("click", () =>
      set(button.getAttribute("aria-checked") !== "true")
    )

    const bar = document.createElement("div")
    bar.className = "compare-bar"
    bar.append(button)
    original.before(bar)
    details.replaceWith(alternative)
    set(true)
  }
}
