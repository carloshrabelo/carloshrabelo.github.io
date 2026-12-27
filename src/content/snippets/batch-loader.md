---
section: utils
order: 5
title:
  pt: "Batch loader com DataLoader"
  en: "Batch loader with DataLoader"
about:
  pt: "O DataLoader junta os pedidos feitos no mesmo tick numa chamada só e divide no maxBatchSize; não precisa de wrapper. O que é seu é a função de lote: uma requisição para muitos ids, que ignora ids vazios e devolve um resultado por id, na ordem pedida, com null para quem não existe (o DataLoader casa os resultados por posição). Sem TanStack: o cache do DataLoader fica ligado e guarda cada usuário durante a sessão."
  en: "DataLoader joins the loads made in the same tick into one call and splits at maxBatchSize; it needs no wrapper. What's yours is the batch function: one request for many ids, which skips empty ids and returns one result per id, in the order asked, with null for missing ones (DataLoader matches results by position). No TanStack: DataLoader's cache stays on and keeps each user for the session."
tags: [TypeScript, DataLoader, Performance, Vitest]
---

**`users/loadUsers.ts`**

```ts
import buildUrl from "../buildUrl"
import { typedFetch } from "../typedFetch"
import { usersEndpoints } from "./endpoints"
import type { User, UserPage } from "./types"

export const MAX_IDS = 50 // the backend rejects longer id lists

/** Batch function: one request for many ids, one result per id in order, null when missing. */
export async function loadUsers(
  ids: readonly string[]
): Promise<(User | null)[]> {
  const valid = ids.filter((id) => id.trim())
  if (!valid.length) return ids.map(() => null)

  const { items } = await typedFetch<UserPage>(
    buildUrl(usersEndpoints.list, {
      ids: valid.join(","),
      page_size: valid.length,
    })
  )
  // The response can come in any order and without some ids.
  const byId = new Map(items.map((user) => [user.id, user]))
  return ids.map((id) => byId.get(id) ?? null)
}
```

**`users/userLoader.ts`**

```ts
import DataLoader from "dataloader"

import { loadUsers, MAX_IDS } from "./loadUsers"

export const userLoader = new DataLoader(loadUsers, { maxBatchSize: MAX_IDS })

// const ana = await userLoader.load("1")
// const [ana, bia] = await userLoader.loadMany(["1", "2"])
```

<details class="tests">
<summary><code>users/loadUsers.test.ts</code></summary>

```ts
import DataLoader from "dataloader"
import { http, HttpResponse } from "msw"
import { beforeEach, describe, expect, it } from "vitest"

import { server } from "../setupTests"
import { usersEndpoints } from "./endpoints"
import { loadUsers } from "./loadUsers"

const user = (id: string) => ({
  id,
  name: `User ${id}`,
  email: `${id}@example.com`,
  status: "active",
})

let calls = 0
beforeEach(() => {
  calls = 0
  // The API answers in its own order and leaves out unknown ids.
  server.use(
    http.get(usersEndpoints.list, ({ request }) => {
      calls++
      const ids = new URL(request.url).searchParams.get("ids")!.split(",")
      const items = ids
        .filter((id) => id !== "x")
        .reverse()
        .map(user)
      return HttpResponse.json({ items, total: items.length })
    })
  )
})

describe("loadUsers", () => {
  it("keeps the order asked, with null for missing ids", async () => {
    expect(await loadUsers(["1", "x", "2"])).toEqual([
      user("1"),
      null,
      user("2"),
    ])
  })

  it("skips empty ids without calling the API when nothing is left", async () => {
    expect(await loadUsers([" ", ""])).toEqual([null, null])
    expect(calls).toBe(0)
  })

  it("is called once for the loads of the same tick", async () => {
    const loader = new DataLoader(loadUsers)
    const [a, b] = await Promise.all([loader.load("1"), loader.load("2")])
    expect([a?.id, b?.id]).toEqual(["1", "2"])
    expect(calls).toBe(1)
  })
})
```

</details>
