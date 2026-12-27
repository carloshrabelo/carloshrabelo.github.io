---
section: utils
order: 3
title:
  pt: "Campos declarativos com caminhos tipados"
  en: "Declarative fields with typed paths"
about:
  pt: 'Descreve uma tela de detalhes como dados: cada campo diz onde está o valor (um caminho como "profile.name", conferido pelo TypeScript), o rótulo, quando aparece e como é formatado. Uma função pura resolve a lista para um objeto, e um hook a memoriza. Valores vazios somem sozinhos, sem um if por campo.'
  en: 'Describes a details screen as data: each field says where its value is (a path like "profile.name", checked by TypeScript), its label, when it shows and how it is formatted. A pure function resolves the list for an object, and a hook memoizes it. Empty values drop out on their own, with no if per field.'
tags: [TypeScript, React, Vitest]
---

**`path.ts`**

```ts
type Primitive =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date

/** Every dot path into T: "id" | "profile" | "profile.name" … */
export type Path<T> = T extends Primitive | readonly unknown[]
  ? never
  : {
      [K in keyof T & string]: NonNullable<T[K]> extends
        | Primitive
        | readonly unknown[]
        ? K
        : K | `${K}.${Path<NonNullable<T[K]>>}`
    }[keyof T & string]

/** The type found at path P of T. */
export type PathValue<
  T,
  P extends string,
> = P extends `${infer K}.${infer Rest}`
  ? K extends keyof T
    ? PathValue<NonNullable<T[K]>, Rest> | Extract<T[K], null | undefined>
    : never
  : P extends keyof T
    ? T[P]
    : never

export function getValue<T, P extends Path<T>>(
  item: T,
  path: P
): PathValue<T, P> {
  return path
    .split(".")
    .reduce<unknown>(
      (value, key) =>
        (value as Record<string, unknown> | null | undefined)?.[key],
      item
    ) as PathValue<T, P>
}
```

**`fields.ts`**

```ts
import type { ReactNode } from "react"

import { getValue, type Path, type PathValue } from "./path"

export type FieldDefinition<T, P extends Path<T> = Path<T>> = {
  [K in P]: {
    /** Text, or a function of the whole item. */
    label: ReactNode | ((item: T) => ReactNode)
    path: K
    /** Shown when the value is missing (null, undefined or ""). */
    fallback?: ReactNode
    /** Receives the raw value and the item: false hides the field. */
    visible?: (value: PathValue<T, K>, item: T) => boolean
    /** Formats a value that is present. */
    format?: (value: NonNullable<PathValue<T, K>>, item: T) => ReactNode
  }
}[P]

export type ResolvedField = { key: string; label: ReactNode; value: ReactNode }

const isMissing = (value: unknown) =>
  value === undefined || value === null || value === ""

/** Pure: returns a function that turns an item into label/value rows. */
export function createFieldResolver<T>(fields: readonly FieldDefinition<T>[]) {
  return (item: T): ResolvedField[] =>
    fields.flatMap((field) => {
      const raw = getValue(item, field.path)
      if (field.visible && !field.visible(raw as never, item)) return []
      if (isMissing(raw) && field.fallback === undefined) return []

      const label =
        typeof field.label === "function" ? field.label(item) : field.label
      const value = isMissing(raw)
        ? field.fallback
        : field.format
          ? field.format(raw as never, item)
          : String(raw)
      return [{ key: field.path, label, value }]
    })
}
```

<details class="tests">
<summary><code>fields.test.ts</code></summary>

```ts
import { describe, expect, it } from "vitest"

import { createFieldResolver, type FieldDefinition } from "./fields"

type User = {
  status: "active" | "invited"
  profile: { name: string; phone?: string | null }
}

const fields: FieldDefinition<User>[] = [
  { label: "Name", path: "profile.name" },
  { label: "Phone", path: "profile.phone" },
  { label: "Status", path: "status", format: (s) => s.toUpperCase() },
  { label: "Invite", path: "status", visible: (s) => s === "invited" },
]

const resolve = createFieldResolver(fields)

describe("createFieldResolver", () => {
  it("resolves paths and formats values", () => {
    expect(resolve({ status: "active", profile: { name: "Ana" } })).toEqual([
      { key: "profile.name", label: "Name", value: "Ana" },
      { key: "status", label: "Status", value: "ACTIVE" },
    ])
  })

  it("drops missing values unless there is a fallback", () => {
    const withFallback = createFieldResolver<User>([
      { label: "Phone", path: "profile.phone", fallback: "—" },
    ])
    expect(
      withFallback({ status: "active", profile: { name: "Ana", phone: null } })
    ).toEqual([{ key: "profile.phone", label: "Phone", value: "—" }])
  })

  it("hides fields whose visible rule fails", () => {
    const rows = resolve({ status: "invited", profile: { name: "Ana" } })
    expect(rows.map((row) => row.label)).toContain("Invite")
  })
})
```

</details>

**`useFieldResolver.ts`**

```ts
import { useMemo } from "react"

import { createFieldResolver, type FieldDefinition } from "./fields"

/** Declare `fields` outside the component: the resolver stays the same between renders. */
export function useFieldResolver<T>(fields: readonly FieldDefinition<T>[]) {
  return useMemo(() => createFieldResolver(fields), [fields])
}
```

**`UserDetails.tsx`**

```tsx
import type { FieldDefinition } from "./fields"
import { useFieldResolver } from "./useFieldResolver"

type User = {
  id: string
  status: "active" | "invited" | "disabled"
  profile: { name: string; email: string; phone?: string | null }
  createdAt: string
  notifications: { email: boolean }
}

const USER_FIELDS: FieldDefinition<User>[] = [
  { label: "Name", path: "profile.name" },
  { label: "E-mail", path: "profile.email" },
  { label: "Phone", path: "profile.phone", fallback: "—" },
  {
    label: "Status",
    path: "status",
    format: (status) => <StatusBadge status={status} />,
  },
  {
    label: "Member since",
    path: "createdAt",
    visible: (_, user) => user.status !== "invited",
    format: (date) => new Date(date).toLocaleDateString(),
  },
]

export function UserDetails({ user }: { user: User }) {
  const resolve = useFieldResolver(USER_FIELDS)
  return (
    <dl>
      {resolve(user).map((row) => (
        <div key={row.key}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
```
