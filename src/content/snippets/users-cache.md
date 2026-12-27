---
section: tanstack
order: 4
title:
  pt: "useUsersCache"
  en: "useUsersCache"
about:
  pt: "As atualizações de cache de um recurso num lugar só. updateUser muda o detalhe em todas as variações da chave (exact: false); syncLists troca os usuários alterados dentro de todas as listas já carregadas, de qualquer filtro e página, sem refazer a busca."
  en: "A resource's cache updates in one place. updateUser changes the detail in every variant of its key (exact: false); syncLists swaps the changed users inside every list already loaded, any filter and page, without refetching."
tags: [TanStack Query, React]
---

**`users/useUsersCache.ts`**

```ts
import { useQueryClient } from "@tanstack/react-query"
import { useCallback } from "react"

import { endpoints } from "./endpoints"
import type { Page, User } from "./types"

export function useUsersCache() {
  const queryClient = useQueryClient()

  const updateUser = useCallback(
    ({ id, ...changes }: Partial<User> & { id: string }) =>
      queryClient.setQueriesData<User>(
        { queryKey: [endpoints.users.detail(id)], exact: false },
        (user) => (user ? { ...user, ...changes } : user)
      ),
    [queryClient]
  )

  const syncLists = useCallback(
    (updated: User[]) => {
      const byId = new Map(updated.map((user) => [user.id, user]))
      queryClient.setQueriesData<Page<User>>(
        { queryKey: [endpoints.users.list], exact: false },
        (page) =>
          page && "items" in page
            ? {
                ...page,
                items: page.items.map((user) => ({
                  ...user,
                  ...byId.get(user.id),
                })),
              }
            : page
      )
      updated.forEach((user) => updateUser(user))
    },
    [queryClient, updateUser]
  )

  return { updateUser, syncLists }
}
```
