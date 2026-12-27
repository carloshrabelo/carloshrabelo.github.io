---
section: tanstack
order: 5
title:
  pt: "usePostUser e usePatchUser"
  en: "usePostUser and usePatchUser"
about:
  pt: "As mutações aceitam as opções do useMutation (menos o mutationFn) e compõem os callbacks: primeiro a lógica de cache do hook, depois a de quem chamou. Assim usePatchUser(id, { onSuccess: closeModal }) funciona sem desligar a atualização otimista. A URL vem do mesmo objeto endpoints das buscas."
  en: "The mutations accept useMutation's options (minus mutationFn) and compose the callbacks: the hook's cache logic first, then the caller's. So usePatchUser(id, { onSuccess: closeModal }) works without turning off the optimistic update. The URL comes from the same endpoints object as the queries."
tags: [TanStack Query, TypeScript]
---

**`users/usePostUser.ts`**

```ts
import {
  type UseMutationOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { request } from "../request"
import { endpoints } from "./endpoints"
import type { User } from "./types"

type NewUser = Pick<User, "name" | "email">
type Options = Omit<UseMutationOptions<User, Error, NewUser>, "mutationFn">

export const usePostUser = ({ onSuccess, ...options }: Options = {}) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) =>
      request<User>(endpoints.users.list, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: async (user, ...rest) => {
      // The details page opens without another request…
      queryClient.setQueryData([endpoints.users.detail(user.id)], user)
      // …and every list refetches, since the new user changes totals and order.
      await queryClient.invalidateQueries({ queryKey: [endpoints.users.list] })
      await onSuccess?.(user, ...rest)
    },
    ...options,
  })
}
```

**`users/usePatchUser.ts`**

```ts
import {
  type UseMutationOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { request } from "../request"
import { endpoints } from "./endpoints"
import type { User, UserChanges } from "./types"
import { useUsersCache } from "./useUsersCache"

type Options = Omit<
  UseMutationOptions<User, Error, UserChanges, User | undefined>,
  "mutationFn"
>

export const usePatchUser = (
  id: string,
  { onMutate, onError, onSettled, ...options }: Options = {}
) => {
  const queryClient = useQueryClient()
  const { updateUser, syncLists } = useUsersCache()
  const queryKey = [endpoints.users.detail(id)]

  return useMutation({
    mutationFn: (changes) =>
      request<User>(endpoints.users.detail(id), {
        method: "PATCH",
        body: JSON.stringify(changes),
      }),
    onMutate: async (changes, context) => {
      // A request in flight would overwrite the optimistic value.
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<User>(queryKey)
      updateUser({ id, ...changes })
      await onMutate?.(changes, context)
      return previous
    },
    onError: (error, changes, previous, context) => {
      queryClient.setQueryData(queryKey, previous)
      onError?.(error, changes, previous, context)
    },
    onSettled: (user, error, changes, previous, context) => {
      if (user) syncLists([user])
      onSettled?.(user, error, changes, previous, context)
    },
    ...options,
  })
}
```
