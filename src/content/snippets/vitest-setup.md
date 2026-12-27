---
section: tests
order: 1
title:
  pt: "Setup do Vitest com MSW"
  en: "Vitest setup with MSW"
about:
  pt: "O setupTests roda antes de cada arquivo de teste: liga um servidor de mocks do MSW compartilhado, usa timers falsos que ainda avançam sozinhos e limpa tudo depois de cada teste, inclusive os handlers trocados. O segundo arquivo mostra os dois jeitos de isolar uma tela: simular o hook com vi.mock ou manter o hook e fazer a API falhar dentro de um teste. Os handlers importam os mesmos endpoints que os hooks."
  en: "setupTests runs before every test file: it starts a shared MSW mock server, uses fake timers that still advance on their own and cleans up after each test, handler overrides included. The second file shows the two ways of isolating a screen: stub the hook with vi.mock, or keep the hook and make the API fail inside one test. Handlers import the same endpoints the hooks do."
tags: [Vitest, MSW, Testing Library]
---

**`setupTests.ts`**

```ts
import "@testing-library/jest-dom/vitest"
import { cleanup } from "@testing-library/react"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest"

export const server = setupServer()

// A request with no handler fails the test instead of reaching the network.
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  // user-event calls jest.advanceTimersByTime with fake timers:
  // https://github.com/testing-library/user-event/issues/1115
  const g = globalThis as typeof globalThis & { jest?: object }
  g.jest = { ...g.jest, advanceTimersByTime: vi.advanceTimersByTime.bind(vi) }
})

afterEach(() => {
  vi.clearAllTimers()
  cleanup()
  // Drops the server.use() overrides of the test that just ran.
  server.resetHandlers()
})
```

<details class="tests">
<summary><code>users/UsersTable.test.tsx</code></summary>

```tsx
import { http, HttpResponse } from "msw"
import { expect, it, vi } from "vitest"

import { server } from "../setupTests"
import { usersEndpoints } from "./endpoints"
import { useGetUserList } from "./useGetUserList"

// 1. Stub the hook: vi.mock is hoisted, so it runs before any import of the hook.
vi.mock("./useGetUserList", () => ({
  useGetUserList: vi.fn(() => ({
    isSuccess: true,
    data: { items: [], total: 0 },
  })),
}))

it("uses the stubbed result", () => {
  expect(useGetUserList().data).toEqual({ items: [], total: 0 })
})

// 2. Keep the hook (no vi.mock in that file) and make the API fail in one test:
it("shows the error state", () => {
  server.use(
    http.get(usersEndpoints.list, () => new HttpResponse(null, { status: 500 }))
  )
  // render the table and expect its error message…
})
```

</details>
