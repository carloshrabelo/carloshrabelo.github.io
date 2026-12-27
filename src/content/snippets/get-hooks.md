---
section: tanstack
group: hooks
order: 2
title:
  pt: "useGetUserList e useGetUser"
  en: "useGetUserList and useGetUser"
about:
  pt: "Os hooks de leitura seguem a assinatura (id, params, options). O options repassa para o useQuery menos o que o hook controla (queryKey e queryFn), e é espalhado antes da configuração estrutural: os padrões ajustáveis, como o placeholderData que mantém a página anterior, ficam antes e podem ser trocados. O enabled é combinado, nunca substituído, para um id vazio não virar /users/undefined. O hook não lê o roteador nem mostra avisos: recebe argumentos e devolve dados."
  en: "Read hooks follow the (id, params, options) signature. options goes to useQuery minus what the hook owns (queryKey and queryFn), and is spread before the structural config: tunable defaults like the placeholderData that keeps the previous page sit before it and can be overridden. enabled is combined, never replaced, so an empty id never becomes /users/undefined. The hook reads no router state and shows no notifications: arguments in, data out."
tags: [TanStack Query, TypeScript]
---

**`users/useGetUserList.ts`**

```ts
import {
  keepPreviousData,
  type UseQueryOptions,
  useQuery,
} from "@tanstack/react-query"

import buildParams from "../buildParams"
import buildUrl from "../buildUrl"
import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import { usersKeys } from "./keys"
import type { GetUserListParams, UserPage } from "./types"

export const DEFAULT_PAGE = { page_number: 1, page_size: 25 }

type Options<TData> = Omit<
  UseQueryOptions<UserPage, Error, TData, ReturnType<typeof usersKeys.list>>,
  "queryKey" | "queryFn"
>

export const useGetUserList = <TData = UserPage>(
  params: GetUserListParams = {},
  options: Options<TData> = {}
) => {
  // Cleaned and sorted: { search: "" } and {} are the same entry.
  const query = buildParams<GetUserListParams, GetUserListParams>(params, {
    defaultValues: DEFAULT_PAGE,
  })
  return useQuery({
    placeholderData: keepPreviousData, // tunable default: before the spread
    ...options,
    queryKey: usersKeys.list(query),
    queryFn: ({ signal }) =>
      request<UserPage>(buildUrl(usersEndpoints.list, query), { signal }),
  })
}
```

**`users/useGetUser.ts`**

```ts
import { type UseQueryOptions, useQuery } from "@tanstack/react-query"

import buildParams from "../buildParams"
import buildUrl from "../buildUrl"
import { request } from "../request"
import { usersEndpoints } from "./endpoints"
import { usersKeys } from "./keys"
import type { GetUserParams, User } from "./types"

type Options<TData> = Omit<
  UseQueryOptions<User, Error, TData, ReturnType<typeof usersKeys.detail>>,
  "queryKey" | "queryFn"
>

export const useGetUser = <TData = User>(
  id: string | undefined,
  params?: GetUserParams,
  { enabled = true, ...options }: Options<TData> = {}
) => {
  const query = buildParams<GetUserParams, GetUserParams>(params ?? {})
  return useQuery({
    ...options,
    queryKey: usersKeys.detail(id, query),
    queryFn: ({ signal }) =>
      request<User>(buildUrl(usersEndpoints.detail(id!), query), { signal }),
    // Combined, never replaced: no id, no request.
    enabled: Boolean(id) && enabled,
  })
}
```
