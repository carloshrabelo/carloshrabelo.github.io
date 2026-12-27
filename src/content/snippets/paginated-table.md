---
section: tanstack
order: 3
title:
  pt: "Tabela paginada com filtros na URL"
  en: "Paginated table with filters in the URL"
about:
  pt: "Página, tamanho e busca moram na URL: o link pode ser compartilhado, o voltar do navegador funciona e a chave do useGetUsers muda junto. Mudar um filtro volta para a página 1, e o keepPreviousData mantém a tabela na tela enquanto a próxima página carrega."
  en: "Page, size and search live in the URL: the link can be shared, the browser's back button works and useGetUsers' key changes with it. Changing a filter goes back to page 1, and keepPreviousData keeps the table on screen while the next page loads."
tags: [TanStack Query, React Router, React]
---

**`users/useUsersTable.ts`**

```ts
import { useSearchParams } from "react-router"

import { DEFAULT_PAGE } from "./constants"
import type { UserFilters } from "./types"
import { useGetUsers } from "./useGetUsers"

export function useUsersTable() {
  const [params, setParams] = useSearchParams()
  const filters: UserFilters = {
    search: params.get("search") ?? undefined,
    status: (params.get("status") as UserFilters["status"]) ?? undefined,
    number: Number(params.get("page") ?? DEFAULT_PAGE.number),
    size: Number(params.get("size") ?? DEFAULT_PAGE.size),
  }

  const query = useGetUsers(filters)

  /** Changes filters; any filter other than the page goes back to page 1. */
  const update = (next: Partial<UserFilters>) =>
    setParams((current) => {
      const merged = new URLSearchParams(current)
      for (const [key, value] of Object.entries(next)) {
        // `number` is the page: it is "page" in the URL.
        const name = key === "number" ? "page" : key
        if (value === undefined || value === "") merged.delete(name)
        else merged.set(name, String(value))
      }
      if (!("number" in next)) merged.delete("page")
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
