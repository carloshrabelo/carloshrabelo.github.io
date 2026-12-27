---
section: tanstack
order: 5
title:
  pt: "Lista infinita com cursor"
  en: "Infinite list with a cursor"
about:
  pt: "Lista de usuários que carrega mais ao rolar, com cursor vindo da API. O select junta as páginas numa lista só e tira repetidos (um usuário criado entre duas páginas pode aparecer nas duas); declarado fora do componente, o resultado é memorizado."
  en: "A user list that loads more on scroll, with a cursor from the API. select joins the pages into one list and removes duplicates (a user created between two pages can show up in both); declared outside the component, its result is memoized."
tags: [TanStack Query, React]
---

**`usersInfiniteQuery.ts`**

```ts
import { infiniteQueryOptions, type InfiniteData } from "@tanstack/react-query"

import { endpoints } from "./endpoints"
import type { User } from "./users.queries"

type CursorPage = { items: User[]; nextCursor: string | null }

// Outside the hook: a stable select is only rerun when the data changes.
function flattenUsers(data: InfiniteData<CursorPage, string | null>): User[] {
  const seen = new Set<string>()
  return data.pages
    .flatMap((page) => page.items)
    .filter((user) => !seen.has(user.id) && Boolean(seen.add(user.id)))
}

export const usersInfiniteQuery = (search = "") =>
  infiniteQueryOptions({
    // Under the list endpoint: invalidating [endpoints.users.list] refreshes it too.
    queryKey: [endpoints.users.list, "infinite", search],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }): Promise<CursorPage> => {
      const params = new URLSearchParams({ search })
      if (pageParam) params.set("cursor", pageParam)
      const response = await fetch(`${endpoints.users.list}?${params}`, {
        signal,
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return response.json()
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: flattenUsers,
  })
```

**`UserList.tsx`**

```tsx
import { useInfiniteQuery } from "@tanstack/react-query"

import { usersInfiniteQuery } from "./usersInfiniteQuery"

export function UserList({ search }: { search: string }) {
  const {
    data: users = [],
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery(usersInfiniteQuery(search))
  return (
    <>
      <ul>
        {users.map((user) => (
          <li key={user.id}>{user.name}</li>
        ))}
      </ul>
      {hasNextPage && (
        <button disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          Load more
        </button>
      )}
    </>
  )
}
```
