---
section: utils
order: 3
title:
  pt: buildUrl
  en: buildUrl
about:
  pt: 'Junta um caminho e parâmetros de busca, aceitando string, objeto ou URLSearchParams. Sem parâmetros (ou com parâmetros vazios), devolve o caminho sem o "?".'
  en: 'Joins a path and search parameters, accepting a string, an object or URLSearchParams. With no parameters (or empty ones), it returns the path without the "?".'
tags: [TypeScript, URL, Vitest]
---

**`buildUrl.ts`**

```ts
/**
 * Builds a URL string from a path and search parameters.
 *
 * @param path The base path or URL.
 * @param params Optional parameters as a string, object, or URLSearchParams.
 * @returns The complete URL string.
 */
export const buildUrl = (
  path: string,
  params?: string | Record<string, string | number | boolean> | URLSearchParams
) => {
  if (!params) return path

  const search =
    typeof params === "string"
      ? params
      : params instanceof URLSearchParams
        ? params.toString()
        : new URLSearchParams(params as Record<string, string>).toString()

  return `${path}${!search ? "" : `?${search}`}`
}

export default buildUrl
```

<details class="tests">
<summary><code>buildUrl.test.ts</code></summary>

```ts
import { expect, it } from "vitest"

import buildUrl from "./buildUrl"

const baseUrl = "https://example.com/api"

it("returns the path unchanged when no parameters are given", () => {
  expect(buildUrl(baseUrl, undefined)).toBe(baseUrl)
})

it("builds the URL from an object", () => {
  expect(buildUrl(baseUrl, { param1: "value1", param2: "value2" })).toBe(
    "https://example.com/api?param1=value1&param2=value2"
  )
})

it("builds the URL from a string", () => {
  expect(buildUrl(baseUrl, "param1=value1&param2=value2")).toBe(
    "https://example.com/api?param1=value1&param2=value2"
  )
})

it("builds the URL from URLSearchParams", () => {
  const params = new URLSearchParams({ param1: "value1", param2: "value2" })
  expect(buildUrl(baseUrl, params)).toBe(
    "https://example.com/api?param1=value1&param2=value2"
  )
})

it("ignores an empty object", () => {
  expect(buildUrl(baseUrl, {})).toBe(baseUrl)
})

it("ignores an empty string", () => {
  expect(buildUrl(baseUrl, "")).toBe(baseUrl)
})
```

</details>
