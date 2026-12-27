---
section: utils
order: 2
title:
  pt: "buildParams"
  en: "buildParams"
about:
  pt: 'Prepara um objeto (ou URLSearchParams) para virar chave de cache e query string, em três passos: limpa os vazios (undefined sempre; null e "" a menos que keepNull ou keepEmptyString), aplica valores padrão e renomeia as chaves com alias, e ordena tudo em ordem alfabética. Com paginated, page_number e page_size entram sozinhos. Mantém 0 e false. A mesma busca gera sempre a mesma chave.'
  en: 'Prepares an object (or URLSearchParams) to become a cache key and query string, in three steps: drops empty values (undefined always; null and "" unless keepNull or keepEmptyString), applies defaults and renames keys with alias, and sorts them alphabetically. With paginated, page_number and page_size are added on their own. Keeps 0 and false. The same search always gives the same key.'
tags: [TypeScript, Vitest]
---

**`cleanObject.ts`**

```ts
export type CleanObjectConfig = Readonly<{
  /** Keep null values. Defaults to false. */
  keepNull?: boolean
  /** Keep empty strings. Defaults to false. */
  keepEmptyString?: boolean
}>

/** Drops undefined (always), null and "" (unless kept). Keeps 0 and false. */
export const cleanObject = <T extends Record<string, unknown>>(
  obj: T,
  { keepNull = false, keepEmptyString = false }: CleanObjectConfig = {}
): Partial<T> =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([, value]) =>
        value !== undefined &&
        (keepNull || value !== null) &&
        (keepEmptyString || value !== "")
    )
  ) as Partial<T>
```

**`buildParams.ts`**

```ts
import { cleanObject, type CleanObjectConfig } from "./cleanObject"

export const PAGE_NUMBER = 1
export const PAGE_SIZE = 25

type Paginated = { number?: number | string; size?: number | string }

export type BuildParamsConfig<T extends Record<string, unknown>> =
  CleanObjectConfig & {
    /** Merged in when a key is missing (or was cleaned out). */
    defaultValues?: Partial<T> | Paginated
    /** Renames keys: { search: "q" }. */
    alias?: { [K in keyof T]?: string }
    /** Adds page_number and page_size (from `number` and `size`) with their defaults. */
    paginated?: boolean
  }

const sortKeys = (obj: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)))

/** Clean → defaults and alias → sorted keys. */
export const buildParams = <
  T extends Record<string, unknown>,
  Result extends Record<string, unknown> = Record<string, string>,
>(
  input: T | URLSearchParams,
  { paginated, alias, defaultValues, ...clean }: BuildParamsConfig<T> = {}
): Result => {
  const obj = (
    input instanceof URLSearchParams ? Object.fromEntries(input) : input
  ) as T

  const aliases: Record<string, string | undefined> = paginated
    ? { number: "page_number", size: "page_size", ...alias }
    : { ...alias }
  const defaults = paginated
    ? { number: PAGE_NUMBER, size: PAGE_SIZE, ...defaultValues }
    : { ...defaultValues }

  const withDefaults = { ...defaults, ...cleanObject(obj, clean) }
  const renamed = Object.fromEntries(
    Object.entries(withDefaults).map(([key, value]) => [
      aliases[key] ?? key,
      value,
    ])
  )
  return sortKeys(renamed) as Result
}

export default buildParams
```

<details class="tests">
<summary><code>buildParams.test.ts</code></summary>

```ts
import { describe, expect, it } from "vitest"

import { buildParams } from "./buildParams"

describe("buildParams", () => {
  it("drops undefined, null and empty strings, keeping 0 and false", () => {
    expect(
      buildParams({
        total: 0,
        valid: false,
        search: "",
        query: null,
        init: undefined,
      })
    ).toEqual({ total: 0, valid: false })
  })

  it("keeps null and empty strings when asked", () => {
    expect(
      buildParams(
        { search: "", query: null },
        { keepNull: true, keepEmptyString: true }
      )
    ).toEqual({ query: null, search: "" })
  })

  it("renames keys with alias", () => {
    expect(buildParams({ search: "Ana" }, { alias: { search: "q" } })).toEqual({
      q: "Ana",
    })
  })

  it("adds pagination with defaults", () => {
    expect(
      buildParams(
        { search: "Ana" },
        { paginated: true, defaultValues: { size: 10 } }
      )
    ).toEqual({
      page_number: 1,
      page_size: 10,
      search: "Ana",
    })
  })

  it("uses a default when the value was cleaned out", () => {
    expect(buildParams({ size: null }, { paginated: true })).toEqual({
      page_number: 1,
      page_size: 25,
    })
  })

  it("accepts URLSearchParams", () => {
    expect(buildParams(new URLSearchParams({ page_number: "2" }))).toEqual({
      page_number: "2",
    })
  })

  it("sorts the keys, so the query string is stable", () => {
    const params = buildParams(
      { search: "a", status: "active", number: 3 },
      { paginated: true }
    )
    expect(
      new URLSearchParams(params as Record<string, string>).toString()
    ).toBe("page_number=3&page_size=25&search=a&status=active")
  })
})
```

</details>
