---
section: tanstack
order: 2
title:
  pt: "useGetUsers e useGetUser"
  en: "useGetUsers and useGetUser"
about:
  pt: "Os hooks de busca. A chave é [endpoint, params]: o primeiro item vem do objeto endpoints e o segundo são os parâmetros normalizados pelo sanitizeObject, os mesmos que viram a query string. Invalidar [endpoints.users.list] atualiza todas as listas; [endpoints.users.list, params], só uma."
  en: "The fetch hooks. The key is [endpoint, params]: the first item comes from the endpoints object and the second is the parameters normalized by sanitizeObject, the same ones that become the query string. Invalidating [endpoints.users.list] refreshes every list; [endpoints.users.list, params], just one."
tags: [TanStack Query, TypeScript]
---

**`users/useGetUsers.ts`**

```ts
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import buildUrl from "../buildUrl"
import { request } from "../request"
import sanitizeObject from "../sanitizeObject"
import { DEFAULT_PAGE } from "./constants"
import { endpoints } from "./endpoints"
import type { Page, User, UserFilters } from "./types"

export const getUsersParams = (filters: UserFilters = {}) =>
  sanitizeObject<UserFilters>(filters, {
    renameKeys: { page: "page_number", size: "page_size" },
    defaultValues: DEFAULT_PAGE,
  })

export const useGetUsers = (filters?: UserFilters) => {
  const params = getUsersParams(filters)
  return useQuery({
    queryKey: [endpoints.users.list, params],
    queryFn: ({ signal }) =>
      request<Page<User>>(buildUrl(endpoints.users.list, params), { signal }),
    // Keeps the previous page on screen while the next one loads.
    placeholderData: keepPreviousData,
  })
}
```

**`users/useGetUser.ts`**

```ts
import { useQuery } from "@tanstack/react-query"

import { request } from "../request"
import { endpoints } from "./endpoints"
import type { User } from "./types"

export const useGetUser = (id: string) =>
  useQuery({
    queryKey: [endpoints.users.detail(id)],
    queryFn: ({ signal }) =>
      request<User>(endpoints.users.detail(id), { signal }),
    enabled: Boolean(id),
  })
```

**`users/index.ts`**

```ts
// Only hooks and types are public: endpoints, request and params stay inside.
export type { Page, User, UserChanges, UserFilters } from "./types"
export { useGetUser } from "./useGetUser"
export { useGetUsers } from "./useGetUsers"
export { usePatchUser } from "./usePatchUser"
export { usePostUser } from "./usePostUser"
export { useSelectUser } from "./useSelectUser"
```
