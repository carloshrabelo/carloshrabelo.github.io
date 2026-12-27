---
section: tests
order: 1
title:
  pt: buildSetupHook
  en: buildSetupHook
about:
  pt: "Cria uma função de setup para testar um hook com os providers do app. O tipo dos parâmetros e do retorno vem do próprio hook - setupUseGetClientUsers({ size: 10 }) já sabe o que aceita e o que devolve."
  en: "Creates a setup function to test a hook inside the app's providers. The parameter and return types come from the hook itself - setupUseGetClientUsers({ size: 10 }) already knows what it takes and returns."
tags: [React, Testing Library, TypeScript]
---

**`buildSetupHook.tsx`**

```tsx
import type React from "react"
import { renderHook, type RenderHookResult } from "@testing-library/react"

type AllTheProvidersProps = {
  children: React.ReactNode
}

/** Wrap with the app's providers (query client, router, theme…). */
export const AllTheProviders = ({ children }: AllTheProvidersProps) => (
  <>{children}</>
)

export const buildSetupHook = <T extends (...args: any[]) => any>(
  useHook: T
) => {
  return (
    ...params: Parameters<T>
  ): RenderHookResult<ReturnType<T>, Parameters<T>> =>
    renderHook(() => useHook(...params), {
      wrapper: AllTheProviders,
    })
}
```

<details class="tests">
<summary><code>useGetClientUsers.test.ts</code></summary>

```ts
import { buildSetupHook } from "./buildSetupHook"
import { useGetClientUsers } from "./useGetClientUsers"

const setupUseGetClientUsers = buildSetupHook(useGetClientUsers)

it("starts loading", () => {
  const { result } = setupUseGetClientUsers({ size: 10 })
  expect(result.current.isPending).toBe(true)
})
```

</details>
