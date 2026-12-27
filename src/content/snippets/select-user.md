---
section: tanstack
order: 6
title:
  pt: "useSelectUser com batch loading"
  en: "useSelectUser with batch loading"
about:
  pt: "Para quem só precisa ler um usuário pelo id (um nome numa célula): procura primeiro nas listas já carregadas e, se não achar, busca pelo createBatchLoader (em Utilitários), que junta os ids pedidos no mesmo tick numa requisição só. Usa a mesma função loadUsers, mas com o cache do loader desligado, porque quem guarda os dados aqui é o TanStack Query."
  en: "For components that only read a user by id (a name in a cell): it looks in the lists already loaded first and, if it isn't there, fetches through createBatchLoader (in Utilities), which joins the ids asked for in the same tick into one request. It uses the same loadUsers function, with the loader's cache off, since TanStack Query holds the data here."
tags: [TanStack Query, Performance]
---

**`users/userQueryLoader.ts`**

```ts
import { createBatchLoader } from "../createBatchLoader"
import { loadUsers, MAX_IDS } from "./loadUsers"
import type { User } from "./types"

// Same batch function as userLoader, with the cache off: TanStack Query holds the data.
export const userQueryLoader = createBatchLoader<string, User | null>({
  batchFn: loadUsers,
  maxBatchSize: MAX_IDS,
  cache: false,
})
```

**`users/useSelectUser.ts`**

```ts
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { endpoints } from "./endpoints"
import type { Page, User } from "./types"
import { userQueryLoader } from "./userQueryLoader"

/** Read-only: no loading or error to handle, just the user once known. */
export const useSelectUser = (id: string) => {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: [endpoints.users.detail(id)],
    queryFn: () => userQueryLoader.load(id),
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
