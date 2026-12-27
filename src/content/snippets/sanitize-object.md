---
section: utils
order: 2
title:
  pt: sanitizeObject
  en: sanitizeObject
about:
  pt: "Prepara um objeto para virar query string - tira undefined, null e strings vazias (configurável), mantém 0 e false, aplica valores padrão, renomeia chaves e ordena tudo em ordem alfabética, para que a mesma busca gere sempre a mesma URL (e a mesma chave de cache)."
  en: "Prepares an object to become a query string - drops undefined, null and empty strings (configurable), keeps 0 and false, applies defaults, renames keys and sorts them alphabetically, so the same search always gives the same URL (and the same cache key)."
tags: [TypeScript, Vitest]
---

**`sanitizeObject.ts`**

```ts
type RenameKeysMap<T extends Record<string, unknown>> = {
  [K in keyof T]?: string
}

type Config<T extends Record<string, unknown>> = {
  /** Optional map from the object's keys to new names. */
  renameKeys?: RenameKeysMap<T>
  /** Optional default values to be applied to the object. */
  defaultValues?: Partial<T>
  /** Optional flag to keep null values. Defaults to false. */
  allowNull?: boolean
  /** Optional flag to keep empty string values. Defaults to false. */
  allowEmptyString?: boolean
}

/**
 * Sanitizes an object by applying default values, renaming keys and
 * filtering invalid values. The result's keys are sorted alphabetically.
 *
 * @param obj The input object to be sanitized.
 * @param config Optional configuration object.
 * @returns A new object with sanitized values.
 */
export const sanitizeObject = <
  T extends Record<string, unknown>,
  Result extends Record<string, string | number | boolean> = Record<
    string,
    string | number | boolean
  >,
>(
  obj: Partial<T>,
  {
    renameKeys,
    defaultValues = {},
    allowNull = false,
    allowEmptyString = false,
  }: Config<T> = {}
): Result => {
  const isValidValue = (value: unknown) =>
    value !== undefined &&
    (allowNull || value !== null) &&
    (allowEmptyString || value !== "")

  const filteredEntries: [string, unknown][] = Object.entries({
    ...defaultValues,
    ...obj,
  }).flatMap(([_key, value]) => {
    const key = renameKeys?.[_key as keyof T] ?? _key

    if (isValidValue(value)) {
      return [[key, value]]
    }
    if (defaultValues[_key] !== undefined) {
      return [[key, defaultValues[_key]]]
    }
    return []
  })

  const sortedEntries = filteredEntries.sort(([keyA], [keyB]) =>
    keyA.localeCompare(keyB)
  )

  return Object.fromEntries(sortedEntries) as Result
}

export default sanitizeObject
```

<details class="tests">
<summary><code>sanitizeObject.test.ts</code></summary>

```ts
import { describe, expect, it } from "vitest"

import { sanitizeObject } from "./sanitizeObject"

const falsyValues = {
  total: 0,
  search: "",
  query: null,
  valid: false,
  init: undefined,
  data: [],
  object: {},
}

describe("sanitizeObject", () => {
  it("removes empty values, keeping 0 and false", () => {
    expect(sanitizeObject(falsyValues)).toEqual({
      total: 0,
      valid: false,
      data: [],
      object: {},
    })
  })

  it("removes only undefined when null and empty strings are allowed", () => {
    const result = sanitizeObject(falsyValues, {
      allowNull: true,
      allowEmptyString: true,
    })

    expect(result).toEqual({
      total: 0,
      search: "",
      query: null,
      valid: false,
      data: [],
      object: {},
    })
  })

  it("renames the keys mapped in renameKeys", () => {
    const input = { number: 10, size: 100, search: "test" }

    const result = sanitizeObject(input, {
      renameKeys: { number: "page_number", size: "page_size" },
    })

    expect(result).toEqual({
      page_number: input.number,
      page_size: input.size,
      search: input.search,
    })
  })

  it("applies default values when a value is missing", () => {
    const input = { search: "query", count: 0, query: null, size: undefined }
    const defaultValues = { number: 1, size: 25, count: 1 }
    const renameKeys = { number: "page_number", size: "page_size" }

    const result = sanitizeObject<{ number: number } | typeof input>(input, {
      renameKeys,
      defaultValues,
    })

    expect(result).toEqual({
      search: input.search,
      count: input.count,
      [renameKeys.number]: defaultValues.number,
      [renameKeys.size]: defaultValues.size,
    })
  })

  it("sorts the keys, so the query string is stable", () => {
    const input = {
      search: "query",
      count: 1,
      query: "null",
      size: 10,
      number: 5,
    }
    const renameKeys = { number: "page_number", size: "page_size" }

    const result = sanitizeObject<typeof input, Record<string, string>>(input, {
      renameKeys,
    })

    expect(new URLSearchParams(result).toString()).toEqual(
      "count=1&page_number=5&page_size=10&query=null&search=query"
    )
  })
})
```

</details>
