---
section: tanstack
group: hooks
order: 7
title:
  pt: "useSelectUser com batch loading"
  en: "useSelectUser with batch loading"
about:
  pt: "Para quem só precisa ler um usuário pelo id (um nome numa célula): procura primeiro nas listas já carregadas e, se não achar, busca por um DataLoader, que junta os ids pedidos no mesmo tick numa requisição só. Usa a mesma função loadUsers do batch loader (em Utilitários), mas com o cache do loader desligado, porque quem guarda os dados aqui é o TanStack Query. O switch mostra o hook sem o initialData, que pede de novo quem já está numa lista."
  en: "For components that only read a user by id (a name in a cell): it looks in the lists already loaded first and, if it isn't there, fetches through a DataLoader, which joins the ids asked for in the same tick into one request. It uses the same loadUsers function as the batch loader (in Utilities), with the loader's cache off, since TanStack Query holds the data here. The switch shows the hook without initialData, which requests again a user already in a list."
tags: [TanStack Query, Performance]
---

**`users/userQueryLoader.ts`**

```ts
import DataLoader from "dataloader"

import { loadUsers, MAX_IDS } from "./loadUsers"

// Same batch function as userLoader, with the cache off: TanStack Query holds the data.
export const userQueryLoader = new DataLoader(loadUsers, {
  maxBatchSize: MAX_IDS,
  cache: false,
})
```

**`users/useSelectUser.ts`**

```ts
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { usersKeys } from "./keys"
import type { User, UserPage } from "./types"
import { userQueryLoader } from "./userQueryLoader"

/** Read-only: no loading or error to handle, just the user once known. */
export const useSelectUser = (id: string) => {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: usersKeys.detail(id),
    queryFn: () => userQueryLoader.load(id),
    initialData: () =>
      queryClient
        .getQueriesData<UserPage>({ queryKey: usersKeys.lists() })
        .flatMap(([, page]) => page?.items ?? [])
        .find((user: User) => user.id === id),
    staleTime: 10 * 60_000,
    enabled: Boolean(id),
  }).data
}
```

<details class="compare">
<summary>initialData</summary>

```ts
import { useQuery } from "@tanstack/react-query"

import { usersKeys } from "./keys"
import { userQueryLoader } from "./userQueryLoader"

// Without initialData: a user already in a loaded list is requested again,
// and the row shows empty until the request comes back.
export const useSelectUser = (id: string) =>
  useQuery({
    queryKey: usersKeys.detail(id),
    queryFn: () => userQueryLoader.load(id),
    staleTime: 10 * 60_000,
    enabled: Boolean(id),
  }).data
```

</details>
