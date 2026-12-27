---
section: react
order: 1
title:
  pt: "useSelect: controller sem render"
  en: "useSelect: a controller with no render"
about:
  pt: "O comportamento de um select (aberto ou fechado, opção destacada, teclado, valor controlado ou não e os atributos ARIA) mora num hook sem markup. Ele devolve getters de props (getTriggerProps, getListProps, getOptionProps), e cada render só decide a aparência: o mesmo hook alimenta um select de formulário e um menu de ordenação. O foco fica no gatilho e a opção destacada é anunciada por aria-activedescendant, como no padrão de combobox só de seleção da WAI-ARIA."
  en: "A select's behavior (open or closed, the highlighted option, the keyboard, a controlled or uncontrolled value and the ARIA attributes) lives in a hook with no markup. It returns prop getters (getTriggerProps, getListProps, getOptionProps), and each render only decides the look: the same hook drives a form select and a sort menu. Focus stays on the trigger and the highlighted option is announced through aria-activedescendant, as in the WAI-ARIA select-only combobox pattern."
tags: [React, TypeScript, A11y, Vitest]
---

**`useSelect.ts`**

```ts
import { type KeyboardEvent, useId, useState } from "react"

export type SelectOption<V extends string = string> = {
  value: V
  label: string
  disabled?: boolean
}

type Options<V extends string> = {
  options: readonly SelectOption<V>[]
  /** Controlled value; leave it out to let the hook keep the value. */
  value?: V | null
  defaultValue?: V | null
  onChange?: (value: V) => void
}

/** Everything a select does, nothing about how it looks. */
export function useSelect<V extends string>({
  options,
  value: controlled,
  defaultValue = null,
  onChange,
}: Options<V>) {
  const id = useId()
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const value = controlled === undefined ? uncontrolled : controlled
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(-1)

  const selectedIndex = options.findIndex((option) => option.value === value)
  // Disabled options are skipped by the keyboard and can't be picked.
  const enabled = options.flatMap((option, index) =>
    option.disabled ? [] : [index]
  )
  const first = enabled[0] ?? -1
  const last = enabled.at(-1) ?? -1

  const openMenu = () => {
    setOpen(true)
    setHighlighted(selectedIndex >= 0 ? selectedIndex : first)
  }
  const close = () => {
    setOpen(false)
    setHighlighted(-1)
  }
  const select = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    if (controlled === undefined) setUncontrolled(option.value)
    onChange?.(option.value)
    close()
  }
  const move = (step: 1 | -1) => {
    const at = enabled.indexOf(highlighted)
    if (at < 0) return setHighlighted(step === 1 ? first : last)
    setHighlighted(enabled[(at + step + enabled.length) % enabled.length])
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => (open ? move(1) : openMenu()),
      ArrowUp: () => (open ? move(-1) : openMenu()),
      Home: () => open && setHighlighted(first),
      End: () => open && setHighlighted(last),
      Enter: () => (open ? select(highlighted) : openMenu()),
      " ": () => (open ? select(highlighted) : openMenu()),
      Escape: () => close(),
    }
    if (event.key === "Tab") return close()
    if (!(event.key in keys)) return
    event.preventDefault()
    keys[event.key]()
  }

  const optionId = (index: number) => `${id}-option-${index}`

  return {
    open,
    value,
    selected: options[selectedIndex],
    getTriggerProps: () => ({
      id: `${id}-trigger`,
      role: "combobox" as const,
      tabIndex: 0,
      "aria-haspopup": "listbox" as const,
      "aria-expanded": open,
      "aria-controls": `${id}-listbox`,
      "aria-activedescendant":
        open && highlighted >= 0 ? optionId(highlighted) : undefined,
      onClick: () => (open ? close() : openMenu()),
      onKeyDown,
      onBlur: close,
    }),
    getListProps: () => ({
      id: `${id}-listbox`,
      role: "listbox" as const,
      "aria-labelledby": `${id}-trigger`,
    }),
    getOptionProps: (index: number) => ({
      id: optionId(index),
      role: "option" as const,
      "aria-selected": index === selectedIndex,
      "aria-disabled": options[index].disabled || undefined,
      "data-highlighted": index === highlighted || undefined,
      onMouseEnter: () => !options[index].disabled && setHighlighted(index),
      // Keeps the focus on the trigger, so the click doesn't close the list first.
      onMouseDown: (event: { preventDefault: () => void }) =>
        event.preventDefault(),
      onClick: () => select(index),
    }),
  }
}
```

<details class="tests">
<summary><code>useSelect.test.tsx</code></summary>

```tsx
import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { Select } from "./Select"

const options = [
  { value: "ana", label: "Ana" },
  { value: "bia", label: "Bia", disabled: true },
  { value: "caio", label: "Caio" },
]

const setup = () => {
  const onChange = vi.fn()
  render(<Select label="Owner" options={options} onChange={onChange} />)
  const trigger = screen.getByRole("combobox")
  const highlighted = () =>
    document.getElementById(trigger.getAttribute("aria-activedescendant")!)
      ?.textContent
  return { onChange, trigger, highlighted }
}

describe("useSelect", () => {
  it("opens with the keyboard and highlights the first option", () => {
    const { trigger, highlighted } = setup()
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    expect(highlighted()).toBe("Ana")
  })

  it("skips disabled options and wraps around", () => {
    const { trigger, highlighted } = setup()
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    expect(highlighted()).toBe("Caio")
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    expect(highlighted()).toBe("Ana")
  })

  it("selects with Enter, calls onChange and closes", () => {
    const { trigger, onChange } = setup()
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    fireEvent.keyDown(trigger, { key: "End" })
    fireEvent.keyDown(trigger, { key: "Enter" })
    expect(onChange).toHaveBeenCalledWith("caio")
    expect(trigger.textContent).toBe("Caio")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
  })

  it("closes with Escape and ignores clicks on disabled options", () => {
    const { trigger, onChange } = setup()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole("option", { name: "Bia" }))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(trigger, { key: "Escape" })
    expect(screen.queryByRole("listbox")).toBeNull()
  })
})
```

</details>

**`Select.tsx`**

```tsx
import { type SelectOption, useSelect } from "./useSelect"

type Props = {
  label: string
  options: readonly SelectOption[]
  value?: string | null
  onChange?: (value: string) => void
}

// A form field render: a label, a box with the value and a list below it.
export function Select({ label, options, value, onChange }: Props) {
  const select = useSelect({ options, value, onChange })
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div
        className="select-trigger"
        aria-label={label}
        {...select.getTriggerProps()}
      >
        {select.selected?.label ?? "Choose…"}
      </div>
      {select.open && (
        <ul className="select-list" {...select.getListProps()}>
          {options.map((option, index) => (
            <li key={option.value} {...select.getOptionProps(index)}>
              {option.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
```

**`SortMenu.tsx`**

```tsx
import { type SelectOption, useSelect } from "./useSelect"

type Sort = "name" | "createdAt" | "status"

const SORTS: SelectOption<Sort>[] = [
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Newest first" },
  { value: "status", label: "Status" },
]

// The same controller, another look: an icon button and a menu with a check mark.
export function SortMenu({ onSort }: { onSort: (sort: Sort) => void }) {
  const select = useSelect({
    options: SORTS,
    defaultValue: "name",
    onChange: onSort,
  })
  return (
    <div className="menu">
      <div
        className="icon-button"
        aria-label="Sort by"
        {...select.getTriggerProps()}
      >
        ⇅
      </div>
      {select.open && (
        <ul className="menu-list" {...select.getListProps()}>
          {SORTS.map((sort, index) => (
            <li key={sort.value} {...select.getOptionProps(index)}>
              <span aria-hidden="true">
                {sort.value === select.value ? "✓" : ""}
              </span>
              {sort.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
```
