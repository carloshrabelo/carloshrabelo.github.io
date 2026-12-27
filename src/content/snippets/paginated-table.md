---
section: tanstack
order: 3
title:
  pt: "Tabela paginada com filtros na URL"
  en: "Paginated table with filters in the URL"
about:
  pt: "Página, tamanho e busca moram na URL: o link pode ser compartilhado, o voltar do navegador funciona e a chave da query muda junto. Mudar um filtro volta para a página 1, e o keepPreviousData do snippet anterior mantém a tabela na tela enquanto a próxima página carrega."
  en: "Page, size and search live in the URL: the link can be shared, the browser's back button works and the query key changes with it. Changing a filter goes back to page 1, and keepPreviousData from the previous snippet keeps the table on screen while the next page loads."
tags: [TanStack Query, React Router, React]
---

**`useUsersTable.ts`**

```ts
import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"

import { usersQuery, type UserFilters } from "./users.queries"

const DEFAULT_SIZE = 25

export function useUsersTable() {
  const [params, setParams] = useSearchParams()
  const filters: UserFilters = {
    search: params.get("search") ?? undefined,
    status: (params.get("status") as UserFilters["status"]) ?? undefined,
    page: Number(params.get("page") ?? 1),
    size: Number(params.get("size") ?? DEFAULT_SIZE),
  }

  const query = useQuery(usersQuery(filters))

  /** Changes filters; any filter other than the page goes back to page 1. */
  const update = (next: Partial<UserFilters>) =>
    setParams((current) => {
      const merged = new URLSearchParams(current)
      for (const [key, value] of Object.entries(next)) {
        if (value === undefined || value === "") merged.delete(key)
        else merged.set(key, String(value))
      }
      if (!("page" in next)) merged.delete("page")
      return merged
    })

  return {
    filters,
    users: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isPending,
    // True while a previous page is shown and the new one is on its way.
    isChangingPage: query.isPlaceholderData,
    update,
  }
}
```
