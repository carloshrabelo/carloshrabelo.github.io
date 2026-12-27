---
section: tests
order: 2
title:
  pt: "Providers de teste"
  en: "Test providers"
about:
  pt: "Um arquivo só com o que todo teste precisa: um QueryClient novo por teste, sem novas tentativas (um erro aparece na hora, sem esperar 3 retries) e sem refazer buscas sozinho, o AllTheProviders que o envolve e um render que devolve o client usado. buildSetupHook e createRenderApp reutilizam os mesmos providers, e o teste pode preencher o cache antes de renderizar."
  en: "One file with what every test needs: a fresh QueryClient per test, with no retries (an error shows at once, without waiting for 3 retries) and no refetching on its own, the AllTheProviders that wraps it and a render that returns the client used. buildSetupHook and createRenderApp reuse the same providers, and a test can fill the cache before rendering."
tags: [TanStack Query, Testing Library, Vitest]
---

**`testProviders.tsx`**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import type { ReactElement, ReactNode } from "react"

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
}

export type AllTheProvidersProps = {
  children: ReactNode
  queryClient?: QueryClient
}

/** The app's providers (query client, theme, translation…), written once. */
export function AllTheProviders({
  children,
  queryClient = createTestQueryClient(),
}: AllTheProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

export function renderWithProviders(
  ui: ReactElement,
  { queryClient = createTestQueryClient() } = {}
) {
  return {
    ...render(
      <AllTheProviders queryClient={queryClient}>{ui}</AllTheProviders>
    ),
    queryClient,
  }
}
```

<details class="tests">
<summary><code>users/UserName.test.tsx</code></summary>

```tsx
import { screen } from "@testing-library/react"
import { expect, it } from "vitest"

import { createTestQueryClient, renderWithProviders } from "../testProviders"
import { usersKeys } from "./keys"
import { useGetUser } from "./useGetUser"

function UserName({ id }: { id: string }) {
  const { data } = useGetUser(id)
  return <p>{data?.name ?? "…"}</p>
}

it("shows a user from the cache without calling the API", () => {
  const queryClient = createTestQueryClient()
  queryClient.setQueryData(usersKeys.detail("1"), {
    id: "1",
    name: "Ana",
    email: "ana@example.com",
    status: "active",
  })
  renderWithProviders(<UserName id="1" />, { queryClient })
  expect(screen.getByText("Ana")).toBeInTheDocument()
})
```

</details>
