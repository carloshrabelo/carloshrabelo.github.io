---
title: "One folder per service for API calls"
description: "How I organize a front end's API calls: one folder per service, endpoints as constants, types generated from OpenAPI and separate hooks for fetching and for reading the cache."
date: 2026-03-10
tags: [TanStack Query, OpenAPI, Architecture]
---

In an app that talks to several backend services, the question "where is the call that fetches users?" should have one answer. Without an agreement, each feature writes its own, with different cache keys for the same data, hand-written types that age and URLs built three different ways.

## The structure

```
api/
  users/
    endpoints.ts          paths, no query string
    keys.ts               query key factory
    types.ts              aliases of the OpenAPI schema
    index.ts              the resource's public surface
    useGetUserList.ts     fetch (with loading and error), test next to it
    useCreateUser.ts      create
    useUpdateUser.ts      edit
    useSelectUser.ts      read from the cache, no loading
```

Each file has one job:

- **`endpoints.ts`** holds only the paths (`usersEndpoints.list`, `usersEndpoints.detail(id)`). Hooks and mocks import the same ones, so a changed path can't leave them out of sync.
- **`keys.ts`** is the key factory: semantic and hierarchical, never a URL (the reasons are in [one convention for API hooks](/blog/api-hooks-convention/)).
- **`types.ts`** defines no types by hand: it gives short names to the types generated from the service's OpenAPI schema (`type User = components["schemas"]["User"]`). When the backend changes a field, TypeScript points at every affected place.
- **`index.ts`** exports only hooks and types. The rest (how the URL is built, the loader, the helpers) stays inside the folder and can change without breaking callers.
- **One file per hook**, with its test next to it. The name says the action, from a closed list of verbs: `useGet*`, `useCreate*`, `useUpdate*`, `useDelete*`.

## Generated types, not written ones

[openapi-typescript](https://openapi-ts.dev/) reads the service's `openapi.yaml` and generates a types file. I run it whenever I touch that service's hooks:

```json
"scripts": {
  "schema:users": "openapi-typescript ./schemas/users.yaml --output ./src/__generated__/users.ts"
}
```

```ts
import type { components } from "../../__generated__/users"

export type User = components["schemas"]["User"]
export type UserPage = components["schemas"]["UserPage"]
```

The gain isn't just autocomplete: the contract gets checked. A field renamed in the backend becomes a compile error, not an `undefined` in production.

## Fetching and reading are different hooks

`useGet*` hooks return everything `useQuery` returns: data, loading, errors. They are for the screen that owns that data.

`useSelect*` hooks are for components that only read: a name in a cell, a counter in the header. They look in the cache first (including lists already loaded), fetch in the background when needed, and can use [batch loading](/blog/batch-loading/) to combine requests. Callers don't deal with loading or errors.

## What this solves

- A query lives in one place, so its cache key is the same on every screen, and invalidating after a mutation refreshes them all.
- Backend changes show up at compile time.
- Newcomers find calls by service and method name, without searching for `fetch(`.

There is repeated code across hooks (building parameters, calling `fetch`, typing the response), and that's the next step: abstract the pattern into a helper or generate the hooks straight from the schema, with tools like [Orval](https://orval.dev/). But the structure comes first: without it, there is no pattern to abstract.
