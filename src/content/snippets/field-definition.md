---
section: utils
order: 6
title:
  pt: "FieldDefinition e useFieldResolver"
  en: "FieldDefinition and useFieldResolver"
about:
  pt: 'Descreve uma tela de detalhes como dados: cada FieldDefinition diz onde está o valor (value, um caminho como "profile.name" conferido pelo TypeScript), o rótulo (uma chave de tradução ou uma função), quando aparece (visible), o padrão (defaultValue) e a formatação (transform). createFieldResolver é uma função pura; useFieldResolver junta a tradução e memoriza. undefined some sempre, e null e "" somem por padrão (exclude). O switch em UserDetails mostra a mesma tela escrita à mão: sem o resolver, a lógica se espalha em ternários pela view; com ele, fica num lugar só e a view é um map sem if/else.'
  en: 'Describes a details screen as data: each FieldDefinition says where its value is (value, a path like "profile.name" checked by TypeScript), its label (a translation key or a function), when it shows (visible), its default (defaultValue) and its formatting (transform). createFieldResolver is a pure function; useFieldResolver adds translation and memoizes. undefined always drops out, and null and "" do by default (exclude). The switch on UserDetails shows the same screen written by hand: without the resolver the logic spreads through the view as ternaries; with it, the logic sits in one place and the view is a map with no if/else.'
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

export type Translate = (key: string) => string

type Context<T> = { item: T; t: Translate }

export type FieldDefinition<T, P extends Path<T> = Path<T>> = {
  [K in P]: {
    /** A translation key, or a function of the item that returns a node. */
    label: string | ((context: Context<T>) => ReactNode)
    /** Dot path into T, checked at compile time. */
    value: K
    /** Shown when the value is null or undefined. */
    defaultValue?: ReactNode
    /** Raw value (before defaultValue) and the item: false hides the field. */
    visible?: (value: PathValue<T, K>, item: T) => boolean
    /** Formats a value that is present. */
    transform?: (
      value: NonNullable<PathValue<T, K>>,
      context: Context<T>
    ) => ReactNode
  }
}[P]

export type ResolvedField = { key: string; label: ReactNode; value: ReactNode }

/** Falsy kinds dropped on top of undefined, which is always dropped. */
export type ExcludedFalsy = "null" | "empty" | "false"
export const DEFAULT_EXCLUDE: readonly ExcludedFalsy[] = ["null", "empty"]

export type FieldResolverOptions = {
  t?: Translate
  exclude?: readonly ExcludedFalsy[]
}

const isExcluded = (value: unknown, exclude: readonly ExcludedFalsy[]) =>
  value === undefined ||
  (value === null && exclude.includes("null")) ||
  (value === "" && exclude.includes("empty")) ||
  (value === false && exclude.includes("false"))

/** Pure (no React): returns a function that turns an item into label/value rows. */
export function createFieldResolver<T>(
  fields: readonly FieldDefinition<T>[],
  { t = (key) => key, exclude = DEFAULT_EXCLUDE }: FieldResolverOptions = {}
) {
  return (item: T): ResolvedField[] =>
    fields.flatMap((field, index) => {
      const raw = getValue(item, field.value)
      if (field.visible && !field.visible(raw as never, item)) return []

      const missing = raw === null || raw === undefined
      // A defaultValue opts the field out of exclusion.
      if (field.defaultValue === undefined ? isExcluded(raw, exclude) : false)
        return []

      const context = { item, t }
      const label =
        typeof field.label === "function"
          ? field.label(context)
          : t(field.label)
      const value = missing
        ? field.defaultValue
        : field.transform
          ? field.transform(raw as never, context)
          : String(raw)
      // The index keeps keys unique when two fields read the same path.
      return [{ key: `${field.value}#${index}`, label, value }]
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
  profile: { name: string; phone?: string | null; nickname?: string }
  notifications: { email: boolean }
}

const ana: User = {
  status: "active",
  profile: { name: "Ana" },
  notifications: { email: false },
}

const fields: FieldDefinition<User>[] = [
  { label: "fields.name", value: "profile.name" },
  { label: "fields.phone", value: "profile.phone" },
  {
    label: "fields.status",
    value: "status",
    transform: (s, { t }) => t(`status.${s}`),
  },
  { label: "fields.invite", value: "status", visible: (s) => s === "invited" },
]

const t = (key: string) => `«${key}»`

describe("createFieldResolver", () => {
  it("resolves paths, translates labels and transforms values", () => {
    expect(createFieldResolver(fields, { t })(ana)).toEqual([
      { key: "profile.name#0", label: "«fields.name»", value: "Ana" },
      { key: "status#2", label: "«fields.status»", value: "«status.active»" },
    ])
  })

  it("uses defaultValue for missing values", () => {
    const resolve = createFieldResolver<User>([
      { label: "Phone", value: "profile.phone", defaultValue: "—" },
    ])
    expect(resolve({ ...ana, profile: { name: "Ana", phone: null } })).toEqual([
      { key: "profile.phone#0", label: "Phone", value: "—" },
    ])
  })

  it("drops null and empty strings by default, and false only when asked", () => {
    const rows = [
      { label: "Nickname", value: "profile.nickname" },
      { label: "E-mail alerts", value: "notifications.email" },
    ] satisfies FieldDefinition<User>[]
    const user = { ...ana, profile: { name: "Ana", nickname: "" } }
    expect(createFieldResolver<User>(rows)(user).map((r) => r.label)).toEqual([
      "E-mail alerts",
    ])
    expect(
      createFieldResolver<User>(rows, { exclude: ["false"] })(user).map(
        (r) => r.label
      )
    ).toEqual(["Nickname"])
  })

  it("hides fields whose visible rule fails", () => {
    const rows = createFieldResolver(fields)({ ...ana, status: "invited" })
    expect(rows.map((row) => row.label)).toContain("fields.invite")
  })
})
```

</details>

**`useFieldResolver.ts`**

```ts
import { useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import {
  createFieldResolver,
  type ExcludedFalsy,
  type FieldDefinition,
} from "./fields"

type Options<T> = {
  /** Declare it outside the component: a stable reference keeps the memo. */
  fields: readonly FieldDefinition<T>[]
  namespace: string
  exclude?: readonly ExcludedFalsy[]
}

export function useFieldResolver<T>({
  fields,
  namespace,
  exclude,
}: Options<T>) {
  const { t, i18n } = useTranslation(namespace)
  // The resolver reads t through a ref, so it always uses the current one.
  const tRef = useRef(t)
  useEffect(() => {
    tRef.current = t
  })

  return useMemo(
    () =>
      createFieldResolver(fields, { t: (key) => tRef.current(key), exclude }),
    // The language is a dependency so the rows re-render translated.
    [fields, exclude, i18n.language]
  )
}
```

**`UserDetails.tsx`**

```tsx
import type { FieldDefinition } from "./fields"
import { StatusBadge } from "./StatusBadge"
import { useFieldResolver } from "./useFieldResolver"

type User = {
  id: string
  status: "active" | "invited" | "disabled"
  profile: { name: string; email: string; phone?: string | null }
  createdAt: string
}

const USER_FIELDS: FieldDefinition<User>[] = [
  { label: "fields.name", value: "profile.name" },
  { label: "fields.email", value: "profile.email" },
  { label: "fields.phone", value: "profile.phone", defaultValue: "—" },
  {
    label: "fields.status",
    value: "status",
    transform: (status, { t }) => (
      <StatusBadge status={status}>{t(`status.${status}`)}</StatusBadge>
    ),
  },
  {
    label: ({ item, t }) =>
      t(item.status === "invited" ? "fields.invitedOn" : "fields.memberSince"),
    value: "createdAt",
    transform: (date) => new Date(date).toLocaleDateString(),
  },
]

export function UserDetails({ user }: { user: User }) {
  const resolve = useFieldResolver({ fields: USER_FIELDS, namespace: "users" })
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

<details class="compare">
<summary>useFieldResolver</summary>

```tsx
import { useTranslation } from "react-i18next"

import { StatusBadge } from "./StatusBadge"

type User = {
  id: string
  status: "active" | "invited" | "disabled"
  profile: { name: string; email: string; phone?: string | null }
  createdAt: string
}

// Without the resolver: every row repeats the markup, the translation and
// the empty check, and adding a field means editing the JSX.
export function UserDetails({ user }: { user: User }) {
  const { t } = useTranslation("users")
  const { profile, status, createdAt } = user
  return (
    <dl>
      {profile.name ? (
        <div>
          <dt>{t("fields.name")}</dt>
          <dd>{profile.name}</dd>
        </div>
      ) : null}
      {profile.email ? (
        <div>
          <dt>{t("fields.email")}</dt>
          <dd>{profile.email}</dd>
        </div>
      ) : null}
      <div>
        <dt>{t("fields.phone")}</dt>
        <dd>{profile.phone ?? "—"}</dd>
      </div>
      <div>
        <dt>{t("fields.status")}</dt>
        <dd>
          <StatusBadge status={status}>{t(`status.${status}`)}</StatusBadge>
        </dd>
      </div>
      <div>
        <dt>
          {t(status === "invited" ? "fields.invitedOn" : "fields.memberSince")}
        </dt>
        <dd>{new Date(createdAt).toLocaleDateString()}</dd>
      </div>
    </dl>
  )
}
```

</details>
