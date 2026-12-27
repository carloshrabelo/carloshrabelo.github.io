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
    constants.ts      default pagination for the endpoints
    endpoints.ts      endpoint paths, by resource
    types.ts          types from the OpenAPI schema
    index.ts          only what is public: hooks and types
    useGetUsers/      fetch (with loading and errors)
    usePostUser/      create
    usePatchUser/     edit
    useSelectUser/    read from the cache, no loading
```

Each file has one job:

- **`endpoints.ts`** holds the paths in an object grouped by resource (`endpoints.users.list`, `endpoints.users.detail(id)`). They become the first item of the [query keys](/blog/query-keys/) and the mutations' URLs, so fetching, editing and invalidating never drift apart.
- **`types.ts`** defines no types by hand: it gives short names to the types generated from the service's OpenAPI schema (`type User = components["schemas"]["User"]`). When the backend changes a field, TypeScript points at every affected place.
- **`index.ts`** exports only hooks and types. The rest (how the URL is built, the loader, the helpers) stays inside the folder and can change without breaking callers.
- **One folder per hook**, named after the HTTP method: `useGet*`, `usePost*`, `usePatch*`, `useDelete*`. The name already says what the hook does and which endpoint it calls.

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
export type GetUsersResponse = components["schemas"]["UserPage"]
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
