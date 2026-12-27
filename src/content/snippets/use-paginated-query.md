---
section: tanstack
order: 1
title:
  pt: useGetClientUsers
  en: useGetClientUsers
about:
  pt: "Junta os dois snippets acima num hook - os parâmetros de página e busca passam pelo sanitizeObject (nomes da API, valores padrão, ordem estável) e viram a chave do cache e a URL do fetch."
  en: "Combines the two snippets above in a hook - the page and search parameters go through sanitizeObject (API names, defaults, stable order) and become both the cache key and the fetch URL."
tags: [React, TanStack Query, TypeScript]
---

**`constants.ts`**

```ts
export const CACHE_TIME = 120 * 60_000 // 120 min
export const STALE_TIME = 120 * 60_000 // 120 min
```

**`useGetClientUsers.ts`**

```ts
import { useQuery } from "@tanstack/react-query"

import buildUrl from "./buildUrl"
import { CACHE_TIME, STALE_TIME } from "./constants"
import sanitizeObject from "./sanitizeObject"

type Props = {
  /** Page number. */
  number?: string | number | null
  /** Items per page. */
  size?: string | number | null
  /** Search text. */
  search?: string | number | null
}

const PATH_CLIENT_USERS = "/api/"

export const useGetClientUsers = (props: Props = {}) => {
  const params = sanitizeObject<Props>(props, {
    renameKeys: { number: "page_number", size: "page_size" },
    defaultValues: { number: 1, size: 25 },
  })

  return useQuery({
    queryKey: [PATH_CLIENT_USERS, params],
    queryFn: () => fetch(buildUrl(PATH_CLIENT_USERS, params)),
    gcTime: CACHE_TIME,
    staleTime: STALE_TIME,
  })
}
```
