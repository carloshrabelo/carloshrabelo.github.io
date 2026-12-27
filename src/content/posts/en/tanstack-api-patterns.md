---
title: "Patterns for an API with TanStack Query"
description: "Mutation hooks that accept TanStack's options without losing their cache logic, helpers that update details and lists at once, and bulk edits that survive partial failures."
date: 2026-08-03
tags: [TanStack Query, Architecture, TypeScript]
---

Much of a front end is tables and forms: list users, edit one, deactivate many, change roles in bulk. Each action touches data shown in several places at once, like the table row, the details page and the counter at the top. These are the patterns I use to keep it all in sync without needless refetching.

## One folder per domain, aggregated at the root

```
api/
  const.ts          BASE = "/api/v2"
  endpoints.ts      combines each domain's endpoints
  keys.ts           combines each domain's keys
  users/
    endpoints.ts  keys.ts  types.ts  index.ts
    useGetUser.ts       useGetUser.test.ts
    useUpdateUser.ts     useUpdateUser.test.ts
    useBulkUpdateUsers.ts
    useCacheUsers.ts
  teams/
  audit/
```

Each domain has the same files (see [one folder per service](/blog/api-structure/)), and the root only aggregates:

```ts
// users/endpoints.ts
export const usersEndpoints = {
  list: `${BASE}/users`,
  detail: (id: string) => `${BASE}/users/${id}`,
  roles: (id: string) => `${BASE}/users/${id}/roles`,
} as const

// endpoints.ts
export const api = {
  users: usersEndpoints,
  teams: teamsEndpoints,
  audit: auditEndpoints,
} as const
```

Keys come from one factory per resource (`usersKeys`), hierarchical and URL-free; the reasons are in [one convention for API hooks](/blog/api-hooks-convention/). Each test sits next to the hook it tests.

## Mutation hooks that take options without losing the cache

Callers of `useUpdateUser` sometimes need to react to the result: close a modal, show a toast, log an event. If the hook takes `onSuccess` and `onError` and just passes them to `useMutation`, the caller's callback **replaces** the hook's cache logic. The fix is to accept TanStack's options, minus `mutationFn`, spread them **before** the hook's config (so nothing the hook owns can be overridden) and **compose** the callbacks: the hook's first, then the caller's.

```ts
type Options = Omit<
  UseMutationOptions<User, Error, UserChanges, User | undefined>,
  "mutationFn"
>

export function useUpdateUser(
  id: string,
  { onMutate, onError, onSettled, ...options }: Options = {}
) {
  const queryClient = useQueryClient()
  const { updateUser, syncLists } = useCacheUsers()

  return useMutation({
    ...options, // before: hook-owned fields can't be overridden
    mutationFn: (changes) =>
      typedFetch<User>(usersEndpoints.detail(id), {
        method: "PATCH",
        body: JSON.stringify(changes),
      }),
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: usersKeys.detail(id) })
      const previous = queryClient.getQueryData<User>(usersKeys.detail(id))
      updateUser({ id, ...changes }) // optimistic
      await onMutate?.(changes)
      return previous
    },
    onError: (error, changes, previous) => {
      queryClient.setQueryData(usersKeys.detail(id), previous) // roll back
      onError?.(error, changes, previous)
    },
    onSettled: (user, error, changes, previous) => {
      if (user) syncLists([user])
      onSettled?.(user, error, changes, previous)
    },
  })
}
```

Callers get TanStack's full interface (`useUpdateUser(id, { onSuccess: closeModal })`), and the cache stays right whatever they pass.

## One cache helper per resource

An edited user shows up on the details page (sometimes in more than one variant, with and without roles) and in every list already loaded, any filter and page. Rather than scattering `setQueryData` across hooks, I gather those updates in a helper:

```ts
export function useCacheUsers() {
  const queryClient = useQueryClient()

  /** Updates the detail in every variant (exact: false matches keys with parameters). */
  const updateUser = useCallback(
    ({ id, ...changes }: Partial<User> & { id: string }) =>
      queryClient.setQueriesData<User>(
        { queryKey: usersKeys.detail(id), exact: false },
        (user) => (user ? { ...user, ...changes } : user)
      ),
    [queryClient]
  )

  /** Swaps the changed users inside every loaded list, without refetching. */
  const syncLists = useCallback(
    (updated: User[]) => {
      const byId = new Map(updated.map((user) => [user.id, user]))
      queryClient.setQueriesData<UserPage>(
        { queryKey: usersKeys.lists(), exact: false },
        (page) =>
          page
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

The table reflects the edit at once, with the server's response, without another request. Invalidation is still the way out for what the helper can't work out, like a user's position in a sorted list.

## Bulk edits with partial failure

Deactivating 30 users at once, when the API only has the single PATCH, means 30 requests. If one fails, `Promise.all` rejects everything and the screen rolls back the 29 that worked. With `Promise.allSettled`, each one gets its own result:

```ts
mutationFn: async (patches: UserPatch[]) => {
  const results = await Promise.allSettled(
    patches.map(({ id, ...changes }) =>
      typedFetch<User>(usersEndpoints.detail(id), { method: "PATCH", body: JSON.stringify(changes) }),
    ),
  )
  const saved = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))
  // It's only an error if nothing was saved.
  if (!saved.length) throw (results[0] as PromiseRejectedResult).reason
  return saved
},
onSettled: (saved = [], _error, patches, previous) => {
  const savedIds = new Set(saved.map((user) => user.id))
  const failed = patches.filter((patch) => !savedIds.has(patch.id))
  // Roll back only the ones that failed and tell the screen, which can offer "try again" for them.
  previous?.filter(({ id }) => !savedIds.has(id)).forEach(({ id, data }) =>
    queryClient.setQueryData(usersKeys.detail(id), data),
  )
  if (failed.length) onFailure?.(failed)
  syncLists(saved)
},
```

The user sees "28 of 30 deactivated" with a retry for the two that failed, instead of a generic error and no change.

## Document the debt in the code itself

Not everything ends up uniform on the first pass. When two keys have different shapes for historical reasons, I leave a comment in the keys file explaining why and what the right shape would be. Whoever touches it next won't "fix" one half and break the other's invalidation, and the debt stays visible so it can become a task.
