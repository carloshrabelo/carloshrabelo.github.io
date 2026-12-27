---
section: tanstack
group: hooks
order: 4
title:
  pt: "useUsersTable"
  en: "useUsersTable"
about:
  pt: "Página, tamanho e busca moram na URL: o link pode ser compartilhado, o voltar do navegador funciona e a chave do useGetUserList muda junto. Quem lê o roteador é este hook de tela, não o hook de API. Mudar um filtro volta para a página 1, e o keepPreviousData mantém a tabela na tela enquanto a próxima página carrega."
  en: "Page, size and search live in the URL: the link can be shared, the browser's back button works and useGetUserList's key changes with it. This screen hook reads the router, not the API hook. Changing a filter goes back to page 1, and keepPreviousData keeps the table on screen while the next page loads."
tags: [TanStack Query, React Router, React]
---

**`screens/useUsersTable.ts`**

```ts
import { useSearchParams } from "react-router"

// A screen hook: it imports the resource's public surface, not its files.
import { DEFAULT_PAGE, type GetUserListParams, useGetUserList } from "../users"

type Filters = {
  search?: string
  status?: GetUserListParams["status"]
  page: number
  size: number
}

export function useUsersTable() {
  const [params, setParams] = useSearchParams()
  const filters: Filters = {
    search: params.get("search") ?? undefined,
    status: (params.get("status") as Filters["status"]) ?? undefined,
    page: Number(params.get("page") ?? DEFAULT_PAGE.page_number),
    size: Number(params.get("size") ?? DEFAULT_PAGE.page_size),
  }

  const query = useGetUserList({
    search: filters.search,
    status: filters.status,
    page_number: filters.page,
    page_size: filters.size,
  })

  /** Changes filters; any filter other than the page goes back to page 1. */
  const update = (next: Partial<Filters>) =>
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
