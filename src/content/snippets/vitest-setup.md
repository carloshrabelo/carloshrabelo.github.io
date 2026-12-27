---
section: tests
order: 3
title:
  pt: Setup do Vitest com MSW
  en: Vitest setup with MSW
about:
  pt: "Setup dos testes com Testing Library e MSW - um servidor de mocks compartilhado, timers falsos que ainda avançam sozinhos e limpeza depois de cada teste. O segundo arquivo mostra como, num teste, simular um hook e um erro da API."
  en: "Test setup with Testing Library and MSW - one shared mock server, fake timers that still advance on their own, and cleanup after each test. The second file shows how to stub a hook and an API error inside a test."
tags: [Vitest, MSW, Testing Library]
---

**`setupTests.ts`**

```ts
import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest"

export const server = setupServer()

beforeAll(() => {
  server.listen()
})

afterAll(() => {
  server.close()
})

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  // user-event calls jest.advanceTimersByTime with fake timers:
  // https://github.com/testing-library/user-event/issues/1115
  globalThis.jest = {
    ...globalThis.jest,
    // @ts-expect-error only the method user-event needs
    advanceTimersByTime: vi.advanceTimersByTime.bind(vi),
  }
})

afterEach(() => {
  vi.clearAllTimers()
  cleanup()
  server.resetHandlers()
})
```

<details class="tests">
<summary><code>UsersTable.test.tsx</code></summary>

```tsx
import { http, HttpResponse } from "msw"
import { vi } from "vitest"

import { server } from "./setupTests"
import { usersEndpoints } from "./users/endpoints"

// Stub a hook: components that call useGetUserList get this result.
// vi.mock is hoisted, so it runs before the component imports the hook.
vi.mock("./users/useGetUserList", () => ({
  useGetUserList: vi.fn(() => ({ isSuccess: true, data: [] })),
}))

// Or keep the hook and make the API fail, only in this test file.
server.use(
  http.get(usersEndpoints.list, () => new HttpResponse(null, { status: 500 }))
)
```

</details>
