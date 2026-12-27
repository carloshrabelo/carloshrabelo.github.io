---
section: tests
order: 3
title:
  pt: "buildSetupHook"
  en: "buildSetupHook"
about:
  pt: "Cria uma função de setup para testar um hook dentro do AllTheProviders. O tipo dos parâmetros e do retorno vem do próprio hook: setupUseGetUserList({ page_size: 10 }) já sabe o que aceita e o que devolve. O teste abaixo responde pelo MSW, com o mesmo endpoint do hook."
  en: "Creates a setup function to test a hook inside AllTheProviders. The parameter and return types come from the hook itself: setupUseGetUserList({ page_size: 10 }) already knows what it takes and returns. The test below answers through MSW, with the hook's own endpoint."
tags: [React, Testing Library, TypeScript]
---

**`buildSetupHook.tsx`**

```tsx
import { renderHook, type RenderHookResult } from "@testing-library/react"

import { AllTheProviders } from "./testProviders"

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any hook signature
export const buildSetupHook =
  <T extends (...args: any[]) => any>(useHook: T) =>
  (...params: Parameters<T>): RenderHookResult<ReturnType<T>, Parameters<T>> =>
    renderHook(() => useHook(...params), { wrapper: AllTheProviders })
```

<details class="tests">
<summary><code>users/useGetUserList.test.ts</code></summary>

```ts
import { waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { expect, it } from "vitest"

import { buildSetupHook } from "../buildSetupHook"
import { server } from "../setupTests"
import { usersEndpoints } from "./endpoints"
import { useGetUserList } from "./useGetUserList"

const setupUseGetUserList = buildSetupHook(useGetUserList)

it("sends the cleaned params and returns the page", async () => {
  let query = ""
  server.use(
    http.get(usersEndpoints.list, ({ request }) => {
      query = new URL(request.url).search
      return HttpResponse.json({ items: [], total: 0 })
    })
  )

  const { result } = setupUseGetUserList({ search: "", page_size: 10 })

  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(result.current.data).toEqual({ items: [], total: 0 })
  expect(query).toBe("?page_number=1&page_size=10")
})
```

</details>
