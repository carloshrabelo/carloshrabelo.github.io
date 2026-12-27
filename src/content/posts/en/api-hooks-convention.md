---
title: "One convention for API hooks"
description: "Hierarchical keys built by a factory, one module per resource, types only from the generated schema and the (id, params, options) signature: the four rules I adopted for API hooks, and why a guide that doesn't choose is never followed."
date: 2026-08-12
tags: [TanStack Query, Architecture, TypeScript]
---

In a large monorepo, I found three ways of writing a TanStack Query key living side by side:

| Where             | Key shape                                                  |
| ----------------- | ---------------------------------------------------------- |
| Older hooks       | `[getRoles(params)]`, a whole URL                          |
| The queries guide | `[ACCOUNT_USERS, params]`, path and params                 |
| The newer domains | `["admin", "accounts", "users", id, params]`, hierarchical |

The guide existed and wasn't adopted. Not because it was wrong, but because **it left the key question open**: it offered a "current" and a "legacy" format without deciding. Each domain answered on its own, and the answers diverged.

A key format isn't a per-file choice. Its value is that a prefix matches across hooks written by different people at different times, so it only pays off if everyone uses the same one.

## One principle, four rules

> Make the API surface explicit, predictable and machine-checkable.

| Principle          | Rule                                                                               | Which also settles                                                                            |
| ------------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Cache identity** | Semantic, hierarchical keys built by a factory. Never a URL.                       | The infinite list gets its own branch, never shared with `useQuery`                           |
| **Ownership**      | One module per resource: `endpoints`, `keys`, `types`, `index`, one hook per file. | One source per path, per key and per type, and mocks import the same `endpoints` the hooks do |
| **API truth**      | Every request and response type aliases the generated schema.                      | A hand-written payload type is treated as a defect                                            |
| **Consumption**    | The signature is `(id, params, options)`, with the id apart from the filters.      | Arguments in, data out: the hook reads no router state and shows no notifications             |

The third column isn't extra rules. It's what each principle already implies once applied.

## The key factory

```ts
export const usersKeys = {
  all: ["users"] as const,
  lists: () => [...usersKeys.all, "list"] as const,
  list: (params?: Partial<GetUserListParams>) =>
    [...usersKeys.lists(), ...(params ? [params] : [])] as const,
  infinite: (params?: Partial<GetUserListParams>) =>
    [...usersKeys.all, "infinite", ...(params ? [params] : [])] as const,
  detail: (id?: string, params?: Partial<GetUserParams>) =>
    [...usersKeys.all, id, ...(params ? [params] : [])] as const,
  roles: (id?: string) => [...usersKeys.all, "roles", id] as const,
}
```

<details class="compare">
<summary>usersKeys</summary>

```ts
// Without the factory: the URL is the key, written again at every call site.
useQuery({
  queryKey: [`/api/v2/users?page_number=1&page_size=25&search=${search}`],
  queryFn: () =>
    request<UserPage>(
      `/api/v2/users?page_number=1&page_size=25&search=${search}`
    ),
})

// Invalidating "every list" means matching strings, and it also sweeps
// /api/v2/users/42, the details, because the prefix is the same.
queryClient.invalidateQueries({
  predicate: (query) => String(query.queryKey[0]).startsWith("/api/v2/users"),
})
```

</details>

Turn the switch off to see what the factory replaces: the URL as the key, repeated at every call, and an invalidation by string prefix that also sweeps the details.

| Rule                                             | Why                                                        |
| ------------------------------------------------ | ---------------------------------------------------------- |
| Everything starts from an `all` tuple            | Invalidating the whole resource is one call                |
| The sub-resource segment comes **before** the id | `[...all, "roles", id]` can sweep "every user's roles"     |
| Params last, typed from the schema               | `Partial<GetUserListParams>`, not `Record<string, string>` |
| Params only when present                         | No params and `{}` give the same key                       |
| One selector per query shape                     | The infinite list has its own branch                       |
| No path in the key                               | Need the URL? Call the endpoint                            |

The segment order has a cost: you gain cross-entity sweeps ("every account's user list") and lose per-entity ones ("everything about this account"), which then need invalidating sub-resource by sub-resource. I recorded that as a decision, since it changes behaviour, not just shape.

## The bug the old guide recommended

For infinite lists, the guide said to "follow the same key pattern as regular queries". Read literally, the same key, that's a collision: `useQuery` stores `T` and `useInfiniteQuery` stores `InfiniteData<T>`. Whichever hook mounts second overwrites the other's shape, and the first then reads a structure it can't parse. That shipped and had to be fixed. Hence the separate `infinite` branch.

## Names

`use<Verb><Entity>`, with the verb right after `use`, naming the **action**, not the HTTP method, from a closed list:

| Verb       | For                       | Example                               |
| ---------- | ------------------------- | ------------------------------------- |
| `Get`      | read one, or a collection | `useGetUser(id)` · `useGetUserList()` |
| `Infinite` | paginated read on scroll  | `useInfiniteUserList()`               |
| `Create`   | POST                      | `useCreateUser()`                     |
| `Update`   | PATCH                     | `useUpdateUser(id)`                   |
| `Replace`  | PUT                       | `useReplaceUserRoles(id)`             |
| `Delete`   | DELETE                    | `useDeleteUser(id)`                   |
| `Cache`    | cache writes, no request  | `useCacheUsers()`                     |

Anything that isn't CRUD takes the domain verb (`useAssignUsersToRole`). The entity is singular for one and takes a `List` suffix for a collection.

## The options argument

Every hook takes `options` last and forwards it to TanStack:

- **It omits what the hook owns**: `queryKey` and `queryFn`, and for the infinite list also `initialPageParam`, `getNextPageParam` and `select`.
- **The key is typed as the fourth generic** (`ReturnType<typeof usersKeys.detail>`), so a shape change shows up in the hook's own signature.
- **It's spread before the structural config**, so callers can't override what the hook owns. Tunable defaults (`staleTime`, `placeholderData`) sit before the spread and stay overridable.
- **`enabled` is combined, never replaced.** A hook that fetches by id guards against an empty id; without that, a call becomes `/users/undefined`.

```ts
export const useGetUser = <TData = User>(
  id: string | undefined,
  params?: GetUserParams,
  { enabled = true, ...options }: Options<TData> = {}
) =>
  useQuery({
    ...options,
    queryKey: usersKeys.detail(id, params),
    queryFn: ({ signal }) =>
      request<User>(buildUrl(usersEndpoints.detail(id!), { ...params }), {
        signal,
      }),
    enabled: Boolean(id) && enabled,
  })
```

## Pure hooks

An API hook reads no router state (except page and size on list hooks), shows no notification and doesn't navigate. It's the rule with the widest reach, because it moves work to the callers: every screen that used a mutation that raised its own toast now has to say what the user sees. That's the right place for it, and it's more code in more files, at least at first.

## What the migration found

Moving a set of resources onto the convention surfaced real defects, which the rules make harder to repeat:

- a hand-written type marked as required a field the response never carries;
- the `list` key was a literal alias of `all`, so invalidating "the lists" swept the whole resource;
- an `enabled` guard was missing, and a screen requested `/accounts/undefined/users`;
- a hook demanded a full payload to read one field, and five screens built objects they didn't have;
- the same schema was generated into two packages by independent scripts, and the copies had already drifted.

## Costs, and what I don't claim

**Costs:** more files (a resource goes from three shared files to a folder), more indirection (the URL comes from `endpoints.ts` and the key from a factory), conventions the compiler doesn't check (the verb list, the spread order), two shapes coexisting during the transition, and a wrong segment order changes what an invalidation sweeps without making a sound.

**I don't claim** any performance, bundle-size or request-count win. What it buys is correctness and lower maintenance cost. In the migrations done, the code got smaller.

## Adoption

1. New hooks follow the convention from approval.
2. Touching an existing hook means bringing it onto the standard, but not its neighbours, which is how reviews stall.
3. A resource migrates whole, in dependency order: generated types, endpoints, key factory, module split, signatures, names.
4. Deviations go on a _known deviations_ list, with the reason. That list is what keeps the standard from becoming aspirational.

The resource's full code is in the [TanStack Query snippets](/snippets/#users-service). The next steps stay as hypotheses: hook factories (`useApi`) or generating hooks and mocks straight from the schema with [Orval](https://orval.dev/), comparing both before building either.
