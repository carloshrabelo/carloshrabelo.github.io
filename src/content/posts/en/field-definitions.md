---
title: "Details screens as data: FieldDefinition"
description: "Why I describe a details screen's fields in a typed list instead of writing JSX per field, and how TypeScript-checked paths, empty-value rules and translation fit into it."
date: 2026-03-11
tags: [TypeScript, React, Architecture]
---

Every app has details screens: a user's profile, an order, an account. They're lists of labels and values, and the obvious way to write them is one JSX block per field:

```tsx
<dl>
  <dt>{t("fields.name")}</dt>
  <dd>{user.profile.name}</dd>

  {user.profile.phone ? (
    <>
      <dt>{t("fields.phone")}</dt>
      <dd>{user.profile.phone}</dd>
    </>
  ) : null}

  {user.status !== "invited" && user.createdAt ? (
    <>
      <dt>{t("fields.memberSince")}</dt>
      <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
    </>
  ) : null}
  {/* …twenty more */}
</dl>
```

It works with five fields. With thirty, spread across tabs, a drawer and a summary modal, the usual problems show up: each field decides in its own way what empty means (`0` disappears because someone wrote `value &&`), the same field is formatted differently on each screen, and renaming `phone` in the API only breaks when someone opens the screen.

## Describe instead of write

The decision was to treat the screen as data. Each field is an object that says **where its value is**, **what it's called**, **when it shows** and **how it's formatted**:

```ts
const USER_FIELDS: FieldDefinition<User>[] = [
  { label: "fields.name", value: "profile.name" },
  { label: "fields.phone", value: "profile.phone", defaultValue: "—" },
  {
    label: "fields.status",
    value: "status",
    transform: (status, { t }) => <StatusBadge status={status}>{t(`status.${status}`)}</StatusBadge>,
  },
  {
    label: "fields.memberSince",
    value: "createdAt",
    visible: (_, user) => user.status !== "invited",
    transform: (date) => new Date(date).toLocaleDateString(),
  },
]
```

And the screen just walks the result:

```tsx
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
```

<details class="compare">
<summary>useFieldResolver</summary>

```tsx
const { t } = useTranslation("users")

return (
  <dl>
    {user.profile.name ? (
      <div>
        <dt>{t("fields.name")}</dt>
        <dd>{user.profile.name}</dd>
      </div>
    ) : null}
    <div>
      <dt>{t("fields.phone")}</dt>
      <dd>{user.profile.phone ?? "—"}</dd>
    </div>
    <div>
      <dt>{t("fields.status")}</dt>
      <dd>
        <StatusBadge status={user.status}>
          {t(`status.${user.status}`)}
        </StatusBadge>
      </dd>
    </div>
    {user.status !== "invited" && user.createdAt ? (
      <div>
        <dt>{t("fields.memberSince")}</dt>
        <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
      </div>
    ) : null}
  </dl>
)
```

</details>

Turn the switch off to see the same screen written by hand: every row repeats the markup, the translation and the empty check, and the logic spreads through the JSX as ternaries. With the resolver it is unified in one place, and the view has no `if` at all.

The full code, with tests, is in the [FieldDefinition and useFieldResolver](/snippets/#field-definition) snippet.

## Why each piece exists

**Typed paths.** `value` isn't just any string: it's `Path<User>`, the union of every possible path (`"profile" | "profile.name" | "profile.phone" | …`). If the API renames `phone`, the generated type changes and the field list stops compiling. `transform` gets the right type too: with `value: "status"`, its parameter is `"active" | "invited" | "disabled"`, not `unknown`.

**One empty-value rule for everything.** `undefined` always drops out, since it's a field that didn't come. `null` and `""` drop out by default, and the `exclude` option changes that for the whole screen (to also hide `false`, say). `0` and `false` stay by default, since they're usually real data. Whoever needs to show something when empty declares a `defaultValue`, which takes that field out of the rule. Nobody writes `value &&` anymore.

**`visible` gets the raw value and the item.** The display rule looks at the data before `defaultValue`, and can depend on another field ("show the join date only if it isn't an invite") without the JSX turning into a tree of conditionals.

**Labels are translation keys.** `label` is a key the resolver translates. When the label depends on the item, it's a function that receives `{ item, t }` and can return a node (a label with a tooltip, for example).

**The resolver is pure.** `createFieldResolver(fields, { t, exclude })` doesn't use React: it takes the list and returns an `item => rows` function. It can be tested with plain objects, without rendering anything, and used outside components (in a CSV export, for example).

**The hook only adds translation and memoization.** `useFieldResolver` takes the namespace's `t` and memoizes the resolver on the `fields` reference. That's why the list lives outside the component: an inline array would be new on every render and rebuild the resolver. `t` is read through a ref, so switching language translates the labels without building another list.

## What you get

- **The view stays readable.** The empty, visibility and formatting rules live in the resolver, in one place; the screen becomes a `map` with no `if`/`else` or ternary per field, and reads top to bottom.
- **A new screen is a new list.** The layout already exists; the work is choosing the fields.
- **The same list serves several places.** The summary drawer uses `USER_FIELDS.slice(0, 4)`, the full page uses all of it, and both format the same way.
- **Review gets easy.** A field diff is one line per field, not a JSX block.
- **The compiler finds broken fields**, not the user.

## When not to use it

Screens with a very specific layout, like a header with an avatar or a chart in the middle, don't need to force everything into a list. I use the definitions for the label-and-value part and write the rest by hand. The rule is the same as for any abstraction: it should remove real repetition, not hide a screen that only shows up once.
