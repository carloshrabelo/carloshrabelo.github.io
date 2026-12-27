---
section: utils
order: 4
title:
  pt: "createBatchLoader"
  en: "createBatchLoader"
about:
  pt: "Junta os pedidos feitos no mesmo tick numa requisição só, sem depender de nenhuma biblioteca de dados: dez células pedindo dez usuários viram uma chamada com dez ids, dividida no limite do backend. Devolve um resultado por id, na ordem pedida, com null para quem não existe. O cache fica ligado por padrão, como no DataLoader; desligue quando outra camada (como o TanStack Query) já guarda os dados."
  en: "Joins the requests made in the same tick into one, without depending on any data library: ten cells asking for ten users become one call with ten ids, split at the backend's limit. It returns one result per id, in the order asked, with null for missing ones. The cache is on by default, as in DataLoader; turn it off when another layer (like TanStack Query) already holds the data."
tags: [TypeScript, DataLoader, Performance, Vitest]
---

**`createBatchLoader.ts`**

```ts
import DataLoader from "dataloader"

type Options<K, V, C> = {
  /** Receives every key asked for in the same tick; returns one value per key, in order. */
  batchFn: DataLoader.BatchLoadFn<K, V>
  /** Most keys per call: the backend's limit. */
  maxBatchSize: number
  /** Keeps each resolved key for the loader's life. On by default. */
  cache?: boolean
  /** Cache key for a key, e.g. for object keys. */
  cacheKeyFn?: (key: K) => C
}

export const createBatchLoader = <K, V, C = K>({
  batchFn,
  ...options
}: Options<K, V, C>) => new DataLoader<K, V, C>(batchFn, options)
```

**`users/loadUsers.ts`**

```ts
import buildUrl from "../buildUrl"
import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import type { User, UserPage } from "./types"

export const MAX_IDS = 50 // the backend rejects longer id lists

/** Batch function: one request for many ids, one result per id, null when missing. */
export async function loadUsers(
  ids: readonly string[]
): Promise<(User | null)[]> {
  const valid = ids.filter((id) => id.trim())
  if (!valid.length) return ids.map(() => null)

  const { items } = await request<UserPage>(
    buildUrl(usersEndpoints.list, {
      ids: valid.join(","),
      page_size: valid.length,
    })
  )
  const byId = new Map(items.map((user) => [user.id, user]))
  return ids.map((id) => byId.get(id) ?? null)
}
```

**`users/userLoader.ts`**

```ts
import { createBatchLoader } from "../createBatchLoader"
import { loadUsers, MAX_IDS } from "./loadUsers"
import type { User } from "./types"

/** Each user stays cached for the page session. */
export const userLoader = createBatchLoader<string, User | null>({
  batchFn: loadUsers,
  maxBatchSize: MAX_IDS,
})

// const ana = await userLoader.load("1")
// const [ana, bia] = await userLoader.loadMany(["1", "2"])
```

<details class="tests">
<summary><code>createBatchLoader.test.ts</code></summary>

```ts
import { describe, expect, it, vi } from "vitest"

import { createBatchLoader } from "./createBatchLoader"

const setup = (options: { maxBatchSize?: number; cache?: boolean } = {}) => {
  const batchFn = vi.fn(async (ids: readonly string[]) =>
    ids.map((id) => (id === "x" ? null : { id }))
  )
  const loader = createBatchLoader({ batchFn, maxBatchSize: 50, ...options })
  return { batchFn, loader }
}

describe("createBatchLoader", () => {
  it("joins the loads of the same tick into one call, keeping the order", async () => {
    const { batchFn, loader } = setup()
    const users = await Promise.all([
      loader.load("2"),
      loader.load("1"),
      loader.load("x"),
    ])
    expect(users).toEqual([{ id: "2" }, { id: "1" }, null])
    expect(batchFn).toHaveBeenCalledTimes(1)
    expect(batchFn).toHaveBeenCalledWith(["2", "1", "x"])
  })

  it("splits at maxBatchSize", async () => {
    const { batchFn, loader } = setup({ maxBatchSize: 2 })
    await loader.loadMany(["1", "2", "3"])
    expect(batchFn.mock.calls).toEqual([[["1", "2"]], [["3"]]])
  })

  it("caches by default, and asks again when the cache is off", async () => {
    const cached = setup()
    await cached.loader.load("1")
    await cached.loader.load("1")
    expect(cached.batchFn).toHaveBeenCalledTimes(1)

    const uncached = setup({ cache: false })
    await uncached.loader.load("1")
    await uncached.loader.load("1")
    expect(uncached.batchFn).toHaveBeenCalledTimes(2)
  })
})
```

</details>
