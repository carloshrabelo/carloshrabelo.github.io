---
section: tanstack
order: 2
title:
  pt: "Chaves e queryOptions por recurso"
  en: "Query keys and queryOptions per resource"
about:
  pt: "Uma fábrica de chaves por recurso, em níveis (todos → listas → lista com filtros → detalhe), e as buscas declaradas com queryOptions. Assim useQuery, prefetch, setQueryData e invalidateQueries usam a mesma chave, com o tipo dos dados junto, e invalidar users.lists() atualiza todas as listas sem tocar nos detalhes."
  en: "One key factory per resource, in levels (all → lists → filtered list → detail), and queries declared with queryOptions. useQuery, prefetch, setQueryData and invalidateQueries then share the same key, with its data type, and invalidating users.lists() refreshes every list without touching the details."
tags: [TanStack Query, TypeScript]
---

**`users.queries.ts`**

```ts
import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import buildUrl from "./buildUrl"
import sanitizeObject from "./sanitizeObject"

export type User = {
  id: string
  name: string
  email: string
  status: "active" | "invited"
}
export type UserFilters = {
  search?: string
  status?: User["status"]
  page?: number
  size?: number
}
export type Page<T> = { items: T[]; total: number }

export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (filters: UserFilters) =>
    [...userKeys.lists(), sanitizeObject(filters)] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json() as Promise<T>
}

export const usersQuery = (filters: UserFilters) =>
  queryOptions({
    queryKey: userKeys.list(filters),
    queryFn: ({ signal }) =>
      request<Page<User>>(buildUrl("/api/users", sanitizeObject(filters)), {
        signal,
      }),
    // Keeps the previous page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })

export const userQuery = (id: string) =>
  queryOptions({
    queryKey: userKeys.detail(id),
    queryFn: ({ signal }) => request<User>(`/api/users/${id}`, { signal }),
  })
```

**`usage.ts`**

```ts
// Same options everywhere: the key and the type travel together.
const { data } = useQuery(usersQuery({ search, page }))
await queryClient.prefetchQuery(userQuery(id))
queryClient.setQueryData(userQuery(id).queryKey, user) // typed as User
queryClient.invalidateQueries({ queryKey: userKeys.lists() })
```
