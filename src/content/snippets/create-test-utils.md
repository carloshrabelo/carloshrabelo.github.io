---
section: tests
order: 5
title:
  pt: "createTestUtils"
  en: "createTestUtils"
about:
  pt: "Junta as peças anteriores numa fábrica: cada app (ou pacote) chama createTestUtils uma vez, com a própria instância de i18n e os próprios providers extras (flags, tema), e recebe AllTheProviders, renderWithProviders, buildSetupHook e renderApp já ligados entre si. O código fica num lugar só, e as diferenças entre apps viram configuração, não cópias do arquivo de testes. Um alias (@test) aponta para o testUtils do app, então nenhum teste importa por caminho relativo nem direto do Testing Library."
  en: "Joins the previous pieces into one factory: each app (or package) calls createTestUtils once, with its own i18n instance and its own extra providers (flags, theme), and gets AllTheProviders, renderWithProviders, buildSetupHook and renderApp already wired together. The code lives in one place, and what differs between apps becomes config, not copies of the test file. An alias (@test) points at the app's testUtils, so no test imports through a relative path or straight from Testing Library."
tags: [Testing Library, React, TypeScript, Vitest]
---

**`createTestUtils.tsx`**

```tsx
import { QueryClientProvider } from "@tanstack/react-query"
import {
  render,
  renderHook,
  type RenderHookResult,
} from "@testing-library/react"
import type { i18n as I18n } from "i18next"
import type { ComponentType, ReactElement, ReactNode } from "react"
import { I18nextProvider } from "react-i18next"

import { createRenderApp } from "./createRenderApp"
import {
  type AllTheProvidersProps,
  createTestQueryClient,
} from "./testProviders"

export type TestUtilsConfig = {
  /** Each app passes its own instance: namespaces and resources differ. */
  i18n: I18n
  /** Providers only this app needs (feature flags, theme…), inside the shared ones. */
  Wrapper?: ComponentType<{ children: ReactNode }>
}

const Passthrough = ({ children }: { children: ReactNode }) => <>{children}</>

export function createTestUtils({
  i18n,
  Wrapper = Passthrough,
}: TestUtilsConfig) {
  function AllTheProviders({
    children,
    queryClient = createTestQueryClient(),
  }: AllTheProvidersProps) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <Wrapper>{children}</Wrapper>
        </QueryClientProvider>
      </I18nextProvider>
    )
  }

  function renderWithProviders(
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any hook signature
  const buildSetupHook =
    <T extends (...args: any[]) => any>(useHook: T) =>
    (
      ...params: Parameters<T>
    ): RenderHookResult<ReturnType<T>, Parameters<T>> =>
      renderHook(() => useHook(...params), { wrapper: AllTheProviders })

  return {
    AllTheProviders,
    createTestQueryClient,
    renderWithProviders,
    buildSetupHook,
    renderApp: createRenderApp(AllTheProviders),
  }
}
```

**`users/i18n.ts`**

```ts
import { createInstance } from "i18next"

// The module's own instance: tests read the real strings, not keys.
export const i18n = createInstance()
void i18n.init({
  lng: "en",
  initImmediate: false, // resources are inline: init synchronously
  resources: {
    en: { users: { greeting: "Hello, {{name}}", beta: "Beta" } },
  },
})
```

**`users/featureFlags.tsx`**

```tsx
import { createContext, type ReactNode, useContext } from "react"

const FlagsContext = createContext<Record<string, boolean>>({})

export function FeatureFlagsProvider({
  flags,
  children,
}: {
  flags: Record<string, boolean>
  children: ReactNode
}) {
  return <FlagsContext.Provider value={flags}>{children}</FlagsContext.Provider>
}

export const useFlag = (name: string) => Boolean(useContext(FlagsContext)[name])
```

**`users/testUtils.tsx`**

```tsx
import type { ReactNode } from "react"

import { createTestUtils } from "../createTestUtils"
import { FeatureFlagsProvider } from "./featureFlags"
import { i18n } from "./i18n"

// The only file that knows this module's setup; tests import it as "@test".
export const {
  AllTheProviders,
  createTestQueryClient,
  renderWithProviders,
  buildSetupHook,
  renderApp,
} = createTestUtils({
  i18n,
  Wrapper: ({ children }: { children: ReactNode }) => (
    <FeatureFlagsProvider flags={{ newProfile: true }}>
      {children}
    </FeatureFlagsProvider>
  ),
})

// One import for everything a test needs: screen, waitFor, userEvent helpers…
export * from "@testing-library/react"
```

**`vitest.config.ts`**

```ts
import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

const testUtils = fileURLToPath(
  new URL("./src/users/testUtils.tsx", import.meta.url)
)

export default defineConfig({
  // The same alias goes in tsconfig.json: "paths": { "@test": ["./src/users/testUtils.tsx"] }
  resolve: { alias: { "@test": testUtils } },
  test: { environment: "jsdom", setupFiles: ["./src/setupTests.ts"] },
})
```

<details class="tests">
<summary><code>users/UserGreeting.test.tsx</code></summary>

```tsx
import { useTranslation } from "react-i18next"
import { describe, expect, it } from "vitest"

import { buildSetupHook, renderApp, renderWithProviders, screen } from "@test"

import { useFlag } from "./featureFlags"

function UserGreeting({ name }: { name: string }) {
  const { t } = useTranslation("users")
  const beta = useFlag("newProfile")
  return (
    <h1>
      {t("greeting", { name })}
      {beta && <small> {t("beta")}</small>}
    </h1>
  )
}

describe("createTestUtils", () => {
  it("renders with the module's translations and its own providers", () => {
    renderWithProviders(<UserGreeting name="Ana" />)
    expect(screen.getByRole("heading").textContent).toBe("Hello, Ana Beta")
  })

  it("gives hooks the same providers", () => {
    const setupUseFlag = buildSetupHook(useFlag)
    expect(setupUseFlag("newProfile").result.current).toBe(true)
  })

  it("renders a screen inside a router", async () => {
    renderApp(<UserGreeting name="Bia" />, {
      currentRoute: { path: "/users/:id" },
      routerOptions: { initialEntries: ["/users/2"] },
    })
    expect(await screen.findByText("Hello, Bia")).toBeTruthy()
  })
})
```

</details>
