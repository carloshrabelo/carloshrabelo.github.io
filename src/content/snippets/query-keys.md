---
section: tanstack
order: 2
title:
  pt: "Endpoints e queryOptions por recurso"
  en: "Endpoints and queryOptions per resource"
about:
  pt: "Um objeto endpoints por serviço, agrupado por recurso (lista, detalhe, ações). Os mesmos caminhos viram a chave das queries e a URL das mutações, então buscar, editar e invalidar sempre falam do mesmo endereço. Invalidar [endpoints.users.list] atualiza todas as listas, de qualquer filtro e página."
  en: "One endpoints object per service, grouped by resource (list, detail, actions). The same paths become the queries' keys and the mutations' URLs, so fetching, editing and invalidating always refer to the same address. Invalidating [endpoints.users.list] refreshes every list, any filter and any page."
tags: [TanStack Query, TypeScript]
---

**`endpoints.ts`**

```ts
const BASE = "/api"

export const endpoints = {
  users: {
    list: `${BASE}/users`,
    detail: (id: string) => `${BASE}/users/${id}`,
    deactivate: (id: string) => `${BASE}/users/${id}/deactivate`,
  },
} as const
```

**`users.queries.ts`**

```ts
import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import buildUrl from "./buildUrl"
import { endpoints } from "./endpoints"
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

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json() as Promise<T>
}

/** Key: [endpoint, params]. Same params in any order → same cache entry. */
export const usersQuery = (filters: UserFilters) => {
  const params = sanitizeObject(filters)
  return queryOptions({
    queryKey: [endpoints.users.list, params],
    queryFn: ({ signal }) =>
      request<Page<User>>(buildUrl(endpoints.users.list, params), { signal }),
    // Keeps the previous page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}

export const userQuery = (id: string) =>
  queryOptions({
    queryKey: [endpoints.users.detail(id)],
    queryFn: ({ signal }) =>
      request<User>(endpoints.users.detail(id), { signal }),
  })
```

**`usage.ts`**

```ts
// Same options everywhere: the key and the type travel together.
const { data } = useQuery(usersQuery({ search, page }))
await queryClient.prefetchQuery(userQuery(id))
queryClient.setQueryData(userQuery(id).queryKey, user) // typed as User
// Every list, any filter and page:
queryClient.invalidateQueries({ queryKey: [endpoints.users.list] })
```
