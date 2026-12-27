---
title: "Query keys: the endpoint first, the parameters second"
description: "Why I replaced keys built from the whole URL with [endpoint, params]: invalidation gets simple, devtools get readable and the same query no longer becomes two cache entries."
date: 2026-12-27
tags: [TanStack Query, TypeScript]
---

In TanStack Query, the key is what identifies a piece of data in the cache. The library uses it to decide whether it already has the response, whether it is stale, what to dedupe and what to drop after a mutation. A poorly designed key breaks nothing on day one, but it keeps charging interest.

## The pattern I avoid: the URL as the key

It's common to start like this:

```ts
const usersUrl = (params?: string) => `/api/users${params ? `?${params}` : ""}`

useQuery({
  queryKey: [usersUrl(params)],
  queryFn: () => fetch(usersUrl(params)).then((r) => r.json()),
})
```

The problems show up over time:

- **Invalidation becomes all or nothing.** The key only matches by the exact string. To refresh every users list after a sign-up, there's no common prefix to aim at.
- **The same query becomes two entries.** `?page=1&size=25` and `?size=25&page=1` are the same query but different strings. Encoding of spaces and accents creates more duplicates.
- **Devtools get unreadable**, with one row per full URL.

## The pattern I use: `[endpoint, params]`

```ts
export const endpoints = {
  users: {
    list: "/api/users",
    detail: (id: string) => `/api/users/${id}`,
  },
} as const

export const useGetUsers = (filters: UserFilters) => {
  const params = buildParams(filters, {
    alias: { search: "q" },
    paginated: true, // number/size → page_number/page_size, with defaults
  })

  return useQuery({
    queryKey: [endpoints.users.list, params],
    queryFn: () => request<Page<User>>(buildUrl(endpoints.users.list, params)),
  })
}
```

The first item is the endpoint path, from one `endpoints` object per service. The second is the parameters object, already normalized. That gives:

- **One entry per parameter combination**, and TanStack compares the object by value, so property order doesn't matter.
- **Two natural invalidation levels**: `[endpoints.users.list]` refreshes every query of the endpoint, and `[endpoints.users.list, params]` only that one.
- **The key and the URL come from the same object.** The `params` in the key is the one that becomes the query string, so they never drift apart.

## Normalize before use

The step that prevents the most bugs is normalizing the parameters before building the key: drop `undefined`, `null` and empty strings, apply defaults and rename to the API's names. I use [buildParams](/snippets/#build-params) for that, with `alias` for the API's names and `paginated` for page and size. It also sorts the keys, so the query string comes out the same whatever order the filters were picked in.

Without it, `{ search: "" }` and `{}` become two cache entries for the same query, and the screen shows a loading state it didn't need.

## Mutations use the same addresses

The `endpoints` object isn't only for keys: mutations build their URL from it. A user's PATCH goes to `endpoints.users.detail(id)`, the same address that is the detail's key, and then invalidates `[endpoints.users.list]`:

```ts
useMutation({
  mutationFn: ({ id, ...changes }: UserChanges) =>
    request<User>(endpoints.users.detail(id), {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
  onSuccess: (user) => {
    queryClient.setQueryData([endpoints.users.detail(user.id)], user)
    return queryClient.invalidateQueries({ queryKey: [endpoints.users.list] })
  },
})
```

Fetching, editing and invalidating now refer to the same address, written in one place. Changing a path in the backend means changing one line. I show the full service in the snippets, starting with the [useGetUsers and useGetUser](/snippets/#query-keys) snippet.
