---
section: tanstack
order: 8
title:
  pt: "Cache salvo no aparelho"
  en: "Cache saved on the device"
about:
  pt: "O app abre com os dados da última visita, mesmo sem internet, e atualiza assim que conecta. Só queries escolhidas e com sucesso são salvas; o buster descarta o que foi salvo quando o formato muda, e o gcTime precisa ser pelo menos o maxAge, senão o cache some antes de ser salvo."
  en: "The app opens with the last visit's data, even offline, and refreshes once it connects. Only chosen, successful queries are saved; the buster drops what was saved when the format changes, and gcTime must be at least maxAge, or the cache is gone before it is saved."
tags: [TanStack Query, PWA]
---

**`queryClient.ts`**

```ts
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister"
import { QueryClient } from "@tanstack/react-query"
import type { PersistQueryClientOptions } from "@tanstack/react-query-persist-client"

import { usersKeys } from "./users/keys"

const MAX_AGE = 24 * 60 * 60_000 // 1 day

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      // Must be ≥ MAX_AGE, or queries are collected before they are persisted.
      gcTime: MAX_AGE,
    },
  },
})

/** localStorage when it can be used (private mode or a full quota can throw). */
function safeStorage(): Storage | undefined {
  try {
    localStorage.setItem("__test__", "1")
    localStorage.removeItem("__test__")
    return localStorage
  } catch {
    return undefined
  }
}

export const persistOptions: Omit<PersistQueryClientOptions, "queryClient"> = {
  persister: createSyncStoragePersister({
    storage: safeStorage(),
    key: "app:queries",
  }),
  maxAge: MAX_AGE,
  // Bump when the shape of the saved data changes.
  buster: "v1",
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      query.queryKey[0] === usersKeys.all[0] &&
      query.state.status === "success",
  },
}
```

**`main.tsx`**

```tsx
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client"
import { createRoot } from "react-dom/client"

import { App } from "./App"
import { persistOptions, queryClient } from "./queryClient"

createRoot(document.getElementById("root")!).render(
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={persistOptions}
  >
    <App />
  </PersistQueryClientProvider>
)
```
