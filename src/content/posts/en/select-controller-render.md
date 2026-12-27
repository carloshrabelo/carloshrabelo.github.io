---
title: "Controller and render in the Select"
description: "Why I separate what a select does (state, focus, keyboard, ARIA) from how it looks, and how that ended two copies of the same list without breaking anyone already using the components."
date: 2025-10-10
tags: [React, Design System, Accessibility]
---

A component library often ends up with two near-identical components:

- a **Select**, which handles everything: the trigger, the popup's position, the selected value and the keyboard;
- a **MenuList**, which only draws a list of items and is used elsewhere, such as action menus.

Visually they're the same list. Inside, each had its own: the Select rendered its own items, with its own async pagination and its own search, and the MenuList did the same its own way. The result was the usual one with duplicated code: repeated logic, different prop names for the same thing (`isFetching` in one, `isLoading` in the other) and every fix made twice, when someone remembered.

## Two layers

The decision was to split the responsibilities into two layers and have one **contain** the other, not replace it:

- **Controller** (the Select): the trigger, opening and closing, focus, position and the accessibility of the whole.
- **Render** (the MenuList): drawing the items, async data, creating an item from the search and moving between items with the keyboard.

```tsx
export function Select({ options, value, onChange, isLoading }: SelectProps) {
  const [open, setOpen] = useState(false)
  // …trigger, position and focus
  return (
    <>
      <Trigger value={value} onClick={() => setOpen(!open)} />
      {open && (
        <ul role="listbox">
          {options.map((option) => (
            <li
              role="option"
              key={option.value}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </li>
          ))}
          {isLoading && <li>Loading…</li>}
        </ul>
      )}
    </>
  )
}
```

<details class="compare">
<summary>MenuList as the render</summary>

```tsx
export function Select({
  options,
  value,
  onChange,
  isLoading,
  onScrollToEnd,
}: SelectProps) {
  const [open, setOpen] = useState(false)
  // …trigger, position and focus: only what belongs to the controller
  return (
    <>
      <Trigger value={value} onClick={() => setOpen(!open)} />
      {open && (
        <MenuList
          items={options}
          value={value}
          isLoading={isLoading}
          onScrollToEnd={onScrollToEnd}
          onChange={onChange}
        />
      )}
    </>
  )
}
```

</details>

The MenuList became the single source of list rendering: whatever it gains, the Select gains too, and it behaves the same on its own or inside the Select.

## In phases, breaking no one

Swapping the list inside the Select in one go would be risky: it was on many screens. The integration happened in four phases, each shippable on its own:

1. **Refactor the MenuList and give it the Select's async support.** `onScrollToEnd` for pagination, and aligned names: `isFetching` becomes `isLoading`, `styleOverrides` becomes `className`.
2. **Keyboard.** ↑ and ↓ move, Enter and Space select, ← and → collapse and expand groups, with the ARIA roles and focus. The behavior only the Select had moved into the list.
3. **Types and creation.** A data type shared by both, and the "Create" option from the search, which only the Select had before.
4. **Integration.** The Select now renders the MenuList. Its public API doesn't change: the old props are still accepted and translated inside.

What leaves the old API becomes a migration table: pagination becomes `onScrollToEnd`, "are there more pages" stays with the caller, and the skeleton is the list's job.

## The cost

The two components now evolve together: a change in the MenuList reaches the Select. That's the price of a single source, and it's why improvements like virtualization or animation start in the list.

## The next step: a controller with no markup

Taking the idea to its limit, the controller doesn't even need to be a component. The state (open, the highlighted option, a controlled or uncontrolled value), the keyboard and the ARIA attributes fit in a hook that returns prop getters, and each render decides only the look: a form select and a sort menu use the same hook. The code, with tests, is in the [useSelect](/snippets/#use-select) snippet.

The names this controller uses (`value`, `onChange(value)`, `open`) come from the [component API conventions](/blog/component-api-conventions/).
