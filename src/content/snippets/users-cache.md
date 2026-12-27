---
section: tanstack
group: hooks
order: 5
title:
  pt: "useCacheUsers"
  en: "useCacheUsers"
about:
  pt: "Escritas imperativas no cache, sem requisição, num lugar só (o verbo Cache da convenção). updateUser muda o detalhe em todas as variações da chave; syncLists troca os usuários alterados dentro de todas as listas carregadas, paginadas e infinitas, sem refazer a busca. As chaves vêm da fábrica, então o alcance de cada escrita é explícito."
  en: "Imperative cache writes, with no request, in one place (the convention's Cache verb). updateUser changes the detail in every variant of its key; syncLists swaps the changed users inside every loaded list, paginated and infinite, without refetching. Keys come from the factory, so each write's reach is explicit."
tags: [TanStack Query, React]
---

**`users/useCacheUsers.ts`**

```ts
import { type InfiniteData, useQueryClient } from "@tanstack/react-query"
import { useCallback } from "react"

import { usersKeys } from "./keys"
import type { User, UserPage } from "./types"

const merge = (page: UserPage, byId: Map<string, User>): UserPage => ({
  ...page,
  items: page.items.map((user) => ({ ...user, ...byId.get(user.id) })),
})

export function useCacheUsers() {
  const queryClient = useQueryClient()

  const updateUser = useCallback(
    ({ id, ...changes }: Partial<User> & { id: string }) =>
      queryClient.setQueriesData<User>(
        { queryKey: usersKeys.detail(id) },
        (user) => (user ? { ...user, ...changes } : user)
      ),
    [queryClient]
  )

  const syncLists = useCallback(
    (updated: User[]) => {
      const byId = new Map(updated.map((user) => [user.id, user]))
      queryClient.setQueriesData<UserPage>(
        { queryKey: usersKeys.lists() },
        (page) => (page ? merge(page, byId) : page)
      )
      queryClient.setQueriesData<InfiniteData<UserPage>>(
        { queryKey: usersKeys.infinite() },
        (data) =>
          data
            ? { ...data, pages: data.pages.map((page) => merge(page, byId)) }
            : data
      )
      updated.forEach((user) => updateUser(user))
    },
    [queryClient, updateUser]
  )

  return { updateUser, syncLists }
}
```
