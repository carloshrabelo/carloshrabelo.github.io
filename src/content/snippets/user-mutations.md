---
section: tanstack
order: 4
title:
  pt: "Cadastro e edição de usuários"
  en: "Creating and editing users"
about:
  pt: "Duas mutações com o cache em mente. O cadastro grava o usuário novo no detalhe e invalida só as listas. A edição é otimista: cancela buscas em andamento, mostra a mudança na hora, desfaz se a API falhar e confirma com o servidor no fim."
  en: "Two mutations with the cache in mind. Creating writes the new user into its detail and invalidates only the lists. Editing is optimistic: it cancels running queries, shows the change at once, rolls back if the API fails and syncs with the server at the end."
tags: [TanStack Query, TypeScript]
---

**`useCreateUser.ts`**

```ts
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { userKeys, userQuery, type User } from "./users.queries"

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: Omit<User, "id" | "status">) => {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return (await response.json()) as User
    },
    onSuccess: (user) => {
      // The details page opens without another request…
      queryClient.setQueryData(userQuery(user.id).queryKey, user)
      // …and every list (any filter, any page) refetches when it is next shown.
      return queryClient.invalidateQueries({ queryKey: userKeys.lists() })
    },
  })
}
```

**`useUpdateUser.ts`**

```ts
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { userKeys, userQuery, type User } from "./users.queries"

type Changes = Partial<Omit<User, "id">> & { id: string }

export function useUpdateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...changes }: Changes) => {
      const response = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return (await response.json()) as User
    },
    onMutate: async ({ id, ...changes }) => {
      const { queryKey } = userQuery(id)
      // A request already in flight would overwrite the optimistic value.
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData(queryKey)
      queryClient.setQueryData(queryKey, (user) =>
        user ? { ...user, ...changes } : user
      )
      return { previous }
    },
    onError: (_error, { id }, context) => {
      queryClient.setQueryData(userQuery(id).queryKey, context?.previous)
    },
    onSettled: (_data, _error, { id }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: userQuery(id).queryKey }),
        queryClient.invalidateQueries({ queryKey: userKeys.lists() }),
      ]),
  })
}
```
