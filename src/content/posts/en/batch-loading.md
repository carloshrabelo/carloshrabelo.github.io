---
title: "Combining requests with batch loading"
description: "When many components each ask for one user, neither fetching everyone nor one request per id works well. A batch loader combines the requests made in the same moment into one."
date: 2025-07-28
tags: [TanStack Query, DataLoader, Performance]
---

A records table shows, on each row, who made the last change. The API only returns the user's id (`modifiedBy: "u-42"`), and the name has to come from another endpoint. It looks like a detail, but this is where many screens get slow or flaky.

## The two obvious ways out, and why they fall short

**Fetch every user at once.** One request, and each row looks the name up in the list. It works with 50 users. With 5,000, the response gets heavy, the page size limit has to grow every month and the screen pays for data it never shows.

**One request per row.** Each cell calls `useUser(id)`, which fetches `/api/users/u-42`. A 100-row table fires up to 100 requests at once. The more requests, the higher the chance one fails, and responses arrive in any order, which opens the door to race conditions.

What I want sits in between: **one request, with only the users the screen needs**.

## Batch loading

The idea comes from [DataLoader](https://github.com/graphql/dataloader): each component still asks for one id (`loader.load("u-42")`), but the loader waits for the end of the current tick, collects every id asked for in that window and makes a single call with all of them. Then it hands each caller its own part.

```ts
import DataLoader from "dataloader"

import { usersEndpoints } from "./endpoints"

type User = { id: string; name: string }

const MAX_IDS = 50 // the backend rejects longer lists

export const userLoader = new DataLoader<string, User | null>(
  async (ids) => {
    const valid = ids.filter((id) => id.trim())
    if (!valid.length) return ids.map(() => null)

    const params = new URLSearchParams({
      ids: valid.join(","),
      size: String(valid.length),
    })
    const response = await fetch(`${usersEndpoints.list}?${params}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { items } = (await response.json()) as { items: User[] }

    // The response can come in any order and miss some ids:
    // DataLoader needs one result per id, in the order asked.
    const byId = new Map(items.map((user) => [user.id, user]))
    return ids.map((id) => byId.get(id) ?? null)
  },
  { maxBatchSize: MAX_IDS, cache: false }
)
```

Three details matter:

- **The order is the request's**, not the response's. DataLoader matches results by position, so the map by id is required.
- **Missing users become `null`**, not an error. A deleted user must not take the whole table down.
- **`maxBatchSize`** splits the batch when the backend limits the ids per call. A hundred requests become two calls of 50, not a hundred.

## What about caching?

DataLoader has its own cache, but the app already has TanStack Query's, with stale times, invalidation and devtools. Two caches for the same data is asking for stale data. So I turn the loader's off (`cache: false`) and keep each user in its own query:

```ts
import { queryOptions, useQuery } from "@tanstack/react-query"

export const userQuery = (id: string) =>
  queryOptions({
    queryKey: usersKeys.detail(id),
    queryFn: () => userLoader.load(id),
    staleTime: 10 * 60_000,
  })

export const useUser = (id: string) => useQuery(userQuery(id)).data
```

<details class="compare">
<summary>userLoader</summary>

```ts
import { queryOptions, useQuery } from "@tanstack/react-query"

// Without the loader: one request per row. A table of 50 users makes 50 calls.
export const userQuery = (id: string) =>
  queryOptions({
    queryKey: usersKeys.detail(id),
    queryFn: () => request<User>(usersEndpoints.detail(id)),
    staleTime: 10 * 60_000,
  })

export const useUser = (id: string) => useQuery(userQuery(id)).data
```

</details>

Turn the switch off to see the same query without the loader: one request per row.

Each row calls `useUser(id)`. TanStack Query dedupes repeated ids and doesn't refetch what is already cached. Whatever is left reaches the loader in the same tick and becomes a single request.

## Read the cache before fetching

Often the user is already cached through another path: the users screen loaded a list that includes them. Before going to the network, it pays to look through the lists already loaded:

```ts
import { useQueryClient } from "@tanstack/react-query"

export function useSelectUser(id: string) {
  const queryClient = useQueryClient()
  return useQuery({
    ...userQuery(id),
    initialData: () =>
      queryClient
        .getQueriesData<{ items: User[] }>({ queryKey: usersKeys.lists() })
        .flatMap(([, page]) => page?.items ?? [])
        .find((user) => user.id === id),
  }).data
}
```

I keep these read hooks (`useSelect*`) apart from the fetch hooks (`useGet*`): a component that only shows a name doesn't need to deal with loading or errors, and the hook decides on its own whether the data comes from the cache, a list or the loader.

## When to use it

Batch loading pays off when many independent components ask for items from the same endpoint and that endpoint accepts several ids at once. If the API doesn't take a list of ids, or the screen always needs every item, a plain paginated query is simpler.

The result in the table: from dozens of requests (or one huge one) down to one or two, with only who is on screen, no race conditions and no change in how each cell asks for its data.

The loader does not depend on TanStack Query: the [batch loader](/snippets/#batch-loader) is just a `new DataLoader` with the batch function, with its cache, and [useSelectUser](/snippets/#select-user) reuses the same batch function with the cache off.
