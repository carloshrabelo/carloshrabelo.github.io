---
section: tests
order: 3
title:
  pt: "createRenderApp"
  en: "createRenderApp"
about:
  pt: 'Renderiza uma tela como no app: dentro dos providers e de um roteador de verdade (createMemoryRouter), com loader, action, errorElement e rotas aninhadas. Sem opções, a tela fica em "/"; com currentRoute.path, a URL inicial vira esse caminho; com routes, a configuração inteira. É uma fábrica: cada pacote passa os próprios providers (tradução, flags) uma vez e todo teste usa o mesmo renderApp.'
  en: 'Renders a screen as in the app: inside the providers and a real router (createMemoryRouter), with loader, action, errorElement and nested routes. With no options the screen sits at "/"; with currentRoute.path the initial URL becomes that path; with routes, the whole config. It''s a factory: each package passes its own providers (translation, flags) once and every test uses the same renderApp.'
tags: [Testing Library, React Router, Vitest]
---

**`createRenderApp.tsx`**

```tsx
import { type QueryClient } from "@tanstack/react-query"
import { render, type RenderResult } from "@testing-library/react"
import type { ComponentType, ReactElement, ReactNode } from "react"
import {
  createMemoryRouter,
  type RouteObject,
  RouterProvider,
} from "react-router"

export type ProvidersProps = { children: ReactNode; queryClient?: QueryClient }

export type RenderAppOptions = {
  /** The whole route config; takes precedence over currentRoute. */
  routes?: RouteObject[]
  /** Extra props for the screen's route (loader, action, errorElement…); path defaults to "/". */
  currentRoute?: Omit<
    RouteObject,
    "path" | "element" | "index" | "children"
  > & { path?: string }
  /** createMemoryRouter options; initialEntries defaults to the first route's path. */
  routerOptions?: Parameters<typeof createMemoryRouter>[1]
  /** A QueryClient of the test's own, e.g. one already seeded. */
  queryClient?: QueryClient
}

export const createRenderApp =
  (Providers: ComponentType<ProvidersProps>) =>
  (
    screen: ReactElement | null,
    { routes, currentRoute, routerOptions, queryClient }: RenderAppOptions = {}
  ): RenderResult => {
    const resolvedRoutes: RouteObject[] = routes ?? [
      {
        ...currentRoute,
        path: currentRoute?.path ?? "/",
        element: screen,
      } as RouteObject,
    ]
    const router = createMemoryRouter(resolvedRoutes, {
      initialEntries: [resolvedRoutes[0]?.path ?? "/"],
      ...routerOptions,
    })
    return render(
      <Providers queryClient={queryClient}>
        <RouterProvider router={router} />
      </Providers>
    )
  }
```

**`testUtils.tsx`**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import { createRenderApp, type ProvidersProps } from "./createRenderApp"

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

// The package's own providers, written once.
function Providers({
  children,
  queryClient = createTestQueryClient(),
}: ProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

export const renderApp = createRenderApp(Providers)
export * from "@testing-library/react"
```

<details class="tests">
<summary><code>UserProfile.test.tsx</code></summary>

```tsx
import { useLoaderData, useParams } from "react-router"
import { describe, expect, it } from "vitest"

import { renderApp, screen } from "./testUtils"

function UserProfile() {
  const { id } = useParams()
  const user = useLoaderData() as { name: string }
  return <h1>{`${user.name} (#${id})`}</h1>
}

describe("renderApp", () => {
  it("renders at / by default", async () => {
    renderApp(<p>Home</p>)
    expect(await screen.findByText("Home")).toBeTruthy()
  })

  it("runs the route's loader with the URL params", async () => {
    renderApp(<UserProfile />, {
      currentRoute: {
        path: "/users/:id",
        loader: ({ params }) => ({ name: `User ${params.id}` }),
      },
      routerOptions: { initialEntries: ["/users/7"] },
    })
    expect(
      await screen.findByRole("heading", { name: "User 7 (#7)" })
    ).toBeTruthy()
  })

  it("takes a whole route config", async () => {
    renderApp(null, {
      routes: [
        { path: "/", element: <p>Home</p> },
        { path: "/settings", element: <p>Settings</p> },
      ],
      routerOptions: { initialEntries: ["/settings"] },
    })
    expect(await screen.findByText("Settings")).toBeTruthy()
  })
})
```

</details>
