---
section: utils
order: 1
title:
  pt: "cleanObject"
  en: "cleanObject"
about:
  pt: 'Tira de um objeto os valores que não devem virar parâmetro: undefined sempre, null e "" a menos que keepNull ou keepEmptyString digam o contrário. Mantém 0 e false, que são dados de verdade. buildCleanObject fixa as opções uma vez e devolve uma função para usar em vários lugares, ou numa composição. É o primeiro passo do buildParams.'
  en: 'Drops the values that shouldn''t become parameters: undefined always, null and "" unless keepNull or keepEmptyString say otherwise. It keeps 0 and false, which are real data. buildCleanObject fixes the options once and returns a function to reuse, or to compose. It is the first step of buildParams.'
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

/** Fixes the options once: const clean = buildCleanObject({ keepNull: true }). */
export const buildCleanObject =
  (config: CleanObjectConfig) =>
  <T extends Record<string, unknown>>(obj: T): Partial<T> =>
    cleanObject(obj, config)
```

<details class="tests">
<summary><code>cleanObject.test.ts</code></summary>

```ts
import { describe, expect, it } from "vitest"

import { buildCleanObject, cleanObject } from "./cleanObject"

const input = {
  total: 0,
  valid: false,
  search: "",
  query: null,
  init: undefined,
}

describe("cleanObject", () => {
  it("drops undefined, null and empty strings, keeping 0 and false", () => {
    expect(cleanObject(input)).toEqual({ total: 0, valid: false })
  })

  it("keeps null and empty strings when asked", () => {
    expect(
      cleanObject(input, { keepNull: true, keepEmptyString: true })
    ).toEqual({
      total: 0,
      valid: false,
      search: "",
      query: null,
    })
  })

  it("always drops undefined", () => {
    expect(
      cleanObject(
        { init: undefined },
        { keepNull: true, keepEmptyString: true }
      )
    ).toEqual({})
  })
})

describe("buildCleanObject", () => {
  it("returns a cleaner with the options fixed", () => {
    const keepNulls = buildCleanObject({ keepNull: true })
    expect(keepNulls(input)).toEqual({ total: 0, valid: false, query: null })
  })
})
```

</details>
