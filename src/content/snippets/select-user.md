---
section: tanstack
order: 6
title:
  pt: "useSelectUser com batch loading"
  en: "useSelectUser with batch loading"
about:
  pt: "Para quem só precisa ler um usuário pelo id (um nome numa célula): procura primeiro nas listas já carregadas e, se não achar, busca pelo loader, que junta os ids pedidos no mesmo tick numa requisição só, dividida no limite do backend. O cache do loader fica desligado porque quem guarda os dados é o TanStack Query."
  en: "For components that only read a user by id (a name in a cell): it looks in the lists already loaded first and, if it isn't there, fetches through the loader, which joins the ids asked for in the same tick into one request, split at the backend's limit. The loader's cache is off because TanStack Query holds the data."
tags: [TanStack Query, DataLoader, Performance]
---

**`users/userLoader.ts`**

```ts
import DataLoader from "dataloader"

import buildUrl from "../buildUrl"
import { request } from "../request"
import { endpoints } from "./endpoints"
import type { Page, User } from "./types"

const MAX_IDS = 50 // the backend rejects longer id lists

export const userLoader = new DataLoader<string, User | null>(
  async (ids) => {
    const valid = ids.filter((id) => id.trim())
    if (!valid.length) return ids.map(() => null)

    const { items } = await request<Page<User>>(
      buildUrl(endpoints.users.list, {
        ids: valid.join(","),
        page_size: valid.length,
      })
    )
    // One result per id, in the order asked; missing users are null, not errors.
    const byId = new Map(items.map((user) => [user.id, user]))
    return ids.map((id) => byId.get(id) ?? null)
  },
  { maxBatchSize: MAX_IDS, cache: false }
)
```

**`users/useSelectUser.ts`**

```ts
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { endpoints } from "./endpoints"
import type { Page, User } from "./types"
import { userLoader } from "./userLoader"

/** Read-only: no loading or error to handle, just the user once known. */
export const useSelectUser = (id: string) => {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: [endpoints.users.detail(id)],
    queryFn: () => userLoader.load(id),
    initialData: () =>
      queryClient
        .getQueriesData<Page<User>>({ queryKey: [endpoints.users.list] })
        .flatMap(([, page]) => (page && "items" in page ? page.items : []))
        .find((user) => user.id === id),
    staleTime: 10 * 60_000,
    enabled: Boolean(id),
  }).data
}
```
