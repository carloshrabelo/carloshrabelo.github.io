---
section: tanstack
group: hooks
order: 3
title:
  pt: "useInfiniteUserList"
  en: "useInfiniteUserList"
about:
  pt: "Lista de usuários que carrega mais ao rolar, com cursor vindo da API. A chave tem um ramo próprio (usersKeys.infinite): o useInfiniteQuery guarda InfiniteData e o useQuery guarda a página, e dividir a mesma chave faz um sobrescrever o formato do outro. O options omite o que o hook controla, inclusive initialPageParam, getNextPageParam e select; o select junta as páginas e tira repetidos."
  en: "A user list that loads more on scroll, with a cursor from the API. The key has its own branch (usersKeys.infinite): useInfiniteQuery stores InfiniteData and useQuery stores the page, and sharing a key makes one overwrite the other's shape. options omits what the hook owns, including initialPageParam, getNextPageParam and select; select joins the pages and removes duplicates."
tags: [TanStack Query, React]
---

**`users/useInfiniteUserList.ts`**

```ts
import {
  type InfiniteData,
  type UseInfiniteQueryOptions,
  useInfiniteQuery,
} from "@tanstack/react-query"

import buildParams from "../buildParams"
import buildUrl from "../buildUrl"
import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import { usersKeys } from "./keys"
import type { GetUserListParams, User, UserPage } from "./types"

type Cursor = string | null

// Outside the hook: a stable select is only rerun when the data changes.
function flattenUsers(data: InfiniteData<UserPage, Cursor>): User[] {
  const seen = new Set<string>()
  return data.pages
    .flatMap((page) => page.items)
    .filter((user) => !seen.has(user.id) && Boolean(seen.add(user.id)))
}

type Options = Omit<
  UseInfiniteQueryOptions<
    UserPage,
    Error,
    User[],
    ReturnType<typeof usersKeys.infinite>,
    Cursor
  >,
  "queryKey" | "queryFn" | "initialPageParam" | "getNextPageParam" | "select"
>

export const useInfiniteUserList = (
  params: Omit<GetUserListParams, "cursor" | "page_number"> = {},
  options: Options = {}
) => {
  const query = buildParams<GetUserListParams, GetUserListParams>(params)
  return useInfiniteQuery({
    ...options,
    queryKey: usersKeys.infinite(query),
    initialPageParam: null as Cursor,
    queryFn: ({ pageParam, signal }) =>
      request<UserPage>(
        buildUrl(usersEndpoints.list, {
          ...query,
          ...(pageParam ? { cursor: pageParam } : {}),
        }),
        { signal }
      ),
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? null,
    select: flattenUsers,
  })
}
```

**`users/UserList.tsx`**

```tsx
import { useInfiniteUserList } from "./useInfiniteUserList"

export function UserList({ search }: { search: string }) {
  const {
    data: users = [],
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteUserList({ search })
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
