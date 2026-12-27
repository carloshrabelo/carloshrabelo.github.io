---
section: tanstack
order: 7
title:
  pt: "Lista infinita com cursor"
  en: "Infinite list with a cursor"
about:
  pt: "Lista de usuários que carrega mais ao rolar, com cursor vindo da API. O select junta as páginas numa lista só e tira repetidos (um usuário criado entre duas páginas pode aparecer nas duas); declarado fora do componente, o resultado é memorizado."
  en: "A user list that loads more on scroll, with a cursor from the API. select joins the pages into one list and removes duplicates (a user created between two pages can show up in both); declared outside the component, its result is memoized."
tags: [TanStack Query, React]
---

**`users/useGetUsersInfinite.ts`**

```ts
import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query"

import buildUrl from "../buildUrl"
import { request } from "../request"
import { endpoints } from "./endpoints"
import type { User } from "./types"

type CursorPage = { items: User[]; nextCursor: string | null }

// Outside the hook: a stable select is only rerun when the data changes.
function flattenUsers(data: InfiniteData<CursorPage, string | null>): User[] {
  const seen = new Set<string>()
  return data.pages
    .flatMap((page) => page.items)
    .filter((user) => !seen.has(user.id) && Boolean(seen.add(user.id)))
}

export const useGetUsersInfinite = (search = "") =>
  useInfiniteQuery({
    // [endpoint, params]: invalidating [endpoints.users.list] refreshes it too.
    queryKey: [endpoints.users.list, { search, infinite: true }],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      request<CursorPage>(
        buildUrl(endpoints.users.list, {
          search,
          ...(pageParam ? { cursor: pageParam } : {}),
        }),
        { signal }
      ),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: flattenUsers,
  })
```

**`users/UserList.tsx`**

```tsx
import { useGetUsersInfinite } from "./useGetUsersInfinite"

export function UserList({ search }: { search: string }) {
  const {
    data: users = [],
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGetUsersInfinite(search)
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
