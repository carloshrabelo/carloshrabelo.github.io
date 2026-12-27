---
title: "One name per concept: component API conventions"
description: "How I choose each prop's name and shape in a component library, so that someone who knows one component can guess the next: state booleans, controlled pairs, callbacks, looks on separate axes and a migration that breaks no one."
date: 2026-12-10
tags: [React, Design System, Architecture]
---

A component library grows one component at a time, and each one picks the names that make sense that day. After a few years, the same concept shows up five ways:

| Concept       | Names living side by side                                                 |
| ------------- | ------------------------------------------------------------------------- |
| Loading       | `isLoading`, `loading`, `isFetching`, `isSubmitting`, `variant="loading"` |
| Disabled      | `disabled`, `isDisabled`, `isNextDisabled`                                |
| Open          | `open`, `isOpen`, `expanded`, `collapsed` (which is the opposite)         |
| Initial value | `defaultValue`, `initialValue`, `initialState`                            |
| Close ✕       | `onClose`, `onDismiss`, `onRemove`                                        |

Every name has a precedent, so none looks wrong. The cost shows up in three places: consumers have to look up each component's props, because knowing one tells them nothing about the next; reviewers can't tell whether a new name is right; and an AI agent copies the first precedent it finds.

## The rule for choosing

The decision was **one name per concept across the whole library**, always chosen in the same order:

1. A rule the team already agreed wins (for example `isLoading` and `on*` callbacks).
2. Otherwise, the name the reference libraries (MUI and Ant Design) share.
3. Otherwise, the better fit of the two, with the reason written down.
4. Otherwise, the name most components already use.

The order matters more than any single choice: a new name is checked against it, and the PR says which rule it used. Adopting one external library wholesale would also fix the inconsistency, but it would bring systems that don't exist here and contradict rules the team already had.

## State booleans: the HTML attribute's name

A state is a bare adjective and, when an HTML attribute exists for it, it uses the attribute's name and meaning: `disabled`, `selected`, `required`, `open`, `expanded`. The only exception is `isLoading`, which was already a rule.

Two traps go away. Inverted polarity: `collapsed` (true = closed) next to `expanded` becomes just `expanded`; `renderIntoPortal` (default true) and `noPortal` become `disablePortal`, default false. And `variant` used as a state: `variant="selected"` combines with nothing, `selected` combines with everything.

There is one `isLoading`, and the component decides what to show from its data: with no items, a skeleton; with items, a "loading more" indicator.

## Values and callbacks

- A controlled value is `value`, with `defaultValue` for the uncontrolled start. A check is `checked` / `defaultChecked`; a popup, `open` / `defaultOpen`. `initialValue` becomes `defaultValue`.
- Every callback is `on` + an event. `onChange` receives **the value first**: `onChange(value, event?)`, because reading the value is the common case.
- A second value gets its own callback: `onPageSizeChange`, `onRowSelectionChange`.
- Closing is `onClose`. A disclosure reports with `onExpandedChange(expanded)`, not `onToggle`, which is a native `<details>` event.
- `onClick` always receives the event.

That last one is a case of the broader rule: **a prop never redefines a native attribute with another meaning**. An `onClick` that receives a boolean, a `title` that is the heading rather than the text, a `type="dismiss"` that clashes with the button's `type`: each one teaches something wrong about HTML.

```tsx
<Switch isOn={notify} onClick={(isOn) => setNotify(isOn)} />
<Accordion collapsed={!open} onToggle={setOpen} />
<TextField initialValue="" hasWarning warning="Required" onChange={(name, value) => save(value)} />
```

<details class="compare">
<summary>one convention</summary>

```tsx
<Switch checked={notify} onChange={setNotify} />
<Accordion expanded={open} onExpandedChange={setOpen} />
<TextField defaultValue="" error errorMessage="Required" onChange={(value) => save(value)} />
```

</details>

## Form fields, styling and attributes

Every form field takes the same props for its label and messages: `label`, `caption`, `helperText`, `error`, `errorMessage`, `optionalLabel` and `required`. The ids and `aria-describedby` are the field's job, not the consumer's, and they live in one shared `Field` wrapper.

Every component's root spreads the remaining props and accepts `className`; the props type extends the root element's HTML attributes. That gives `data-testid` and `aria-*` for free. An inner part is styled through `styles={{ part }}`, instead of a `styleOverrides` with five different shapes.

A component's name says what it is, not how it's built: suffixes like `*Entry`, `*View` and `*DropDown` go, and the common web term comes in (`Input`, `Tabs`, `Menu`).

## Looks on separate axes

The same reasoning applies to looks. When `variant` can be emphasis, state, status or even another component, a selected, secondary card with an error can't be written. The answer is **one prop per axis**, each with one meaning:

- `variant` is the emphasis: `primary | secondary | tertiary`.
- `color` is the status: `success | info | warning | error`. Danger is `color="error"`, not `variant="delete"`.
- `size` uses one scale, `xs`–`xl`, and each component takes the subset the design has. Two values never render the same size.
- A floating element's position is `placement` (`bottom-end`), replacing `position`, `expandLeft` and `reverse`.

The axes combine freely (`variant="secondary" color="error" selected`) and each maps to a Figma property with the same name, so the handoff is one to one.

Along the same lines, look-alike components get a rule for choosing. Four "rounded labels" become two: **does the user act on it? Chip. Otherwise, Badge.** The count circle becomes a component of its own.

## Migrating without breaking

Renaming everything at once would break every consumer. Each change follows the same steps:

1. The new name goes in next to the old one, which keeps working with `/** @deprecated Use 'newName' */`. When both are passed, the new one wins.
2. It ships in a minor release.
3. `@deprecated` strikes through every old use in the editor, and consumers migrate at their own pace.
4. The old name goes in the next major, with removals batched together and a migration list in the changelog.

The order starts with the form fields, which have the most conflicts and share the new props, and goes one component per PR so each review stays small.

## What you get

- Someone who knows one component can guess the next one's props.
- Most names are the ones people know from MUI and Ant, so they feel familiar to newcomers.
- Reviewers and AI agents have one written rule to check against, not many precedents.

The select controller I show in [Controller and render in the Select](/blog/select-controller-render/) already follows this convention: `value`, `onChange(value)` and `open`.
