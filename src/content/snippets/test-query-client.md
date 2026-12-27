---
section: tests
order: 2
title:
  pt: "QueryClient de teste"
  en: "Test QueryClient"
about:
  pt: "Um QueryClient novo por teste, sem novas tentativas (um erro aparece na hora, sem esperar 3 retries) e sem refazer buscas sozinho. Entra no AllTheProviders do buildSetupHook, e o teste pode preencher o cache antes de renderizar."
  en: "A fresh QueryClient per test, with no retries (an error shows at once, without waiting for 3 retries) and no refetching on its own. It goes into buildSetupHook's AllTheProviders, and a test can fill the cache before rendering."
tags: [TanStack Query, Testing Library, Vitest]
---

**`renderWithProviders.tsx`**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import type { ReactNode } from "react"

export function testQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
}

export function renderWithProviders(
  ui: ReactNode,
  { queryClient = testQueryClient() } = {}
) {
  return {
    ...render(
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    ),
    queryClient,
  }
}
```

<details class="tests">
<summary><code>UserPage.test.tsx</code></summary>

```tsx
import { screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { renderWithProviders, testQueryClient } from "./renderWithProviders"
import { UserPage } from "./UserPage"
import { endpoints } from "./users/endpoints"

it("shows a user from the cache without calling the API", () => {
  const queryClient = testQueryClient()
  queryClient.setQueryData([endpoints.users.detail("1")], {
    id: "1",
    name: "Ana",
    email: "ana@example.com",
    status: "active",
  })

  renderWithProviders(<UserPage id="1" />, { queryClient })

  expect(screen.getByText("Ana")).toBeInTheDocument()
})
```

</details>
