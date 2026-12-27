---
section: tanstack
group: hooks
order: 6
title:
  pt: "useCreateUser e useUpdateUser"
  en: "useCreateUser and useUpdateUser"
about:
  pt: "O verbo diz a ação, não o método HTTP: Create é POST, Update é PATCH. O options é espalhado antes da configuração do hook, então mutationFn e o cache não podem ser sobrescritos, e os callbacks de quem chama rodam depois dos do hook. Os hooks não mostram avisos: quem chama decide o que o usuário vê."
  en: "The verb names the action, not the HTTP method: Create is POST, Update is PATCH. options is spread before the hook's config, so mutationFn and the cache can't be overridden, and the caller's callbacks run after the hook's. The hooks show no notifications: the caller decides what the user sees."
tags: [TanStack Query, TypeScript]
---

**`users/useCreateUser.ts`**

```ts
import {
  type UseMutationOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import { usersKeys } from "./keys"
import type { CreateUserRequest, User } from "./types"

type Options = Omit<
  UseMutationOptions<User, Error, CreateUserRequest>,
  "mutationFn"
>

export const useCreateUser = ({ onSuccess, ...options }: Options = {}) => {
  const queryClient = useQueryClient()
  return useMutation({
    ...options,
    mutationFn: (input) =>
      request<User>(usersEndpoints.list, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: async (user, ...rest) => {
      // The details page opens without another request…
      queryClient.setQueryData(usersKeys.detail(user.id), user)
      // …and both list branches refetch, since totals and order changed.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: usersKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: usersKeys.infinite() }),
      ])
      await onSuccess?.(user, ...rest)
    },
  })
}
```

**`users/useUpdateUser.ts`**

```ts
import {
  type QueryKey,
  type UseMutationOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query"

import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import { usersKeys } from "./keys"
import type { UpdateUserRequest, User } from "./types"
import { useCacheUsers } from "./useCacheUsers"

type Options = Omit<
  UseMutationOptions<User, Error, UpdateUserRequest, Snapshot>,
  "mutationFn"
>

// Every variant of the detail (with and without params), to roll back all of them.
type Snapshot = [QueryKey, User | undefined][]

export const useUpdateUser = (
  id: string,
  { onMutate, onError, onSettled, ...options }: Options = {}
) => {
  const queryClient = useQueryClient()
  const { updateUser, syncLists } = useCacheUsers()

  return useMutation({
    ...options,
    mutationFn: (changes) =>
      request<User>(usersEndpoints.detail(id), {
        method: "PATCH",
        body: JSON.stringify(changes),
      }),
    onMutate: async (changes, context) => {
      // A request in flight would overwrite the optimistic value.
      await queryClient.cancelQueries({ queryKey: usersKeys.detail(id) })
      const previous = queryClient.getQueriesData<User>({
        queryKey: usersKeys.detail(id),
      })
      updateUser({ id, ...changes })
      await onMutate?.(changes, context)
      return previous
    },
    onError: (error, changes, previous, context) => {
      previous?.forEach(([key, user]) => queryClient.setQueryData(key, user))
      onError?.(error, changes, previous, context)
    },
    onSettled: (user, error, changes, previous, context) => {
      if (user) syncLists([user])
      onSettled?.(user, error, changes, previous, context)
    },
  })
}
```

**`users/UserForm.tsx`**

```tsx
import { useUpdateUser } from "./useUpdateUser"

// The caller owns what the user sees: the hook raises no notification.
export function UserForm({ id, onSaved }: { id: string; onSaved: () => void }) {
  const update = useUpdateUser(id, {
    onSuccess: onSaved,
    onError: () => alert("Could not save the user."),
  })
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const name = new FormData(event.currentTarget).get("name")
        update.mutate({ name: String(name) })
      }}
    >
      <input name="name" />
      <button disabled={update.isPending}>Save</button>
    </form>
  )
}
```
