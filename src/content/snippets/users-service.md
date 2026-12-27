---
section: tanstack
order: 1
title:
  pt: "Um serviço: endpoints, tipos e request"
  en: "A service: endpoints, types and request"
about:
  pt: "A base de cada serviço de API: o objeto endpoints agrupado por recurso, os tipos (aqui escritos à mão; num projeto real, gerados do schema OpenAPI), a paginação padrão e um request tipado que falha em erro HTTP. Os snippets seguintes usam só isto."
  en: "The base of each API service: the endpoints object grouped by resource, the types (written by hand here; generated from the OpenAPI schema in a real project), the default pagination and a typed request that fails on HTTP errors. The next snippets use only this."
tags: [TanStack Query, TypeScript, OpenAPI]
---

**`users/endpoints.ts`**

```ts
const BASE = "/api/v2"

export const endpoints = {
  users: {
    list: `${BASE}/users`,
    detail: (id: string) => `${BASE}/users/${id}`,
    deactivate: (id: string) => `${BASE}/users/${id}/deactivate`,
  },
} as const
```

**`users/types.ts`**

```ts
// In a real project: type User = components["schemas"]["User"] (openapi-typescript).
export type User = {
  id: string
  name: string
  email: string
  status: "active" | "invited" | "disabled"
}

export type UserFilters = {
  search?: string
  status?: User["status"]
  /** Page number (buildParams turns it into page_number). */
  number?: number
  size?: number
}

export type Page<T> = { items: T[]; total: number }

export type UserChanges = Partial<Omit<User, "id">>
```

**`users/constants.ts`**

```ts
export const DEFAULT_PAGE = { number: 1, size: 25 }
```

**`request.ts`**

```ts
/** fetch with a typed body that throws on HTTP errors, so TanStack Query sees them. */
export async function request<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json() as Promise<T>
}
```
