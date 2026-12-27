---
title: "One test utility per app, not one per folder"
description: "Why I replaced test helper files copied between packages with a factory, createTestUtils, that each app configures once, and an alias that ends relative imports."
date: 2026-01-15
tags: [Testing, Testing Library, Architecture]
---

In a monorepo with several packages, every package ends up with its own `utils/tests.tsx`: a `render` that wraps the component in the providers, a `buildSetupHook`, a test QueryClient. It starts as a copy of another package's file and, six months later, they are different versions. Some packages also have a `testHelpers.tsx` next to it, with half of the same functions, and each test imports from one of the two:

```tsx
import { waitFor } from "@testing-library/react"

import { render } from "../../utils/tests"
import { createQueryClient } from "../../../testHelpers"
```

The problems show up slowly:

- **Each package tests in a slightly different environment.** One fixes the QueryClient's `retry`, the others never hear about it.
- **Moving a test breaks its imports.** The relative path depends on how many folders there are up to `utils`, and the diff of a folder move fills with noise.
- **Nobody knows which file is the right one.** With `utils/tests` and `testHelpers` side by side, the same function exists twice.

## What changes between packages, and what doesn't

Looking at the copies side by side, most of the code was the same. What actually changed was little: **the i18n instance** (each package has its own namespaces and strings) and **an extra provider here and there**, like feature flags or a theme.

That calls for a factory: the shared code lives in one place, and what changes comes in as config.

```tsx
export function createTestUtils({ i18n, Wrapper }: TestUtilsConfig) {
  function AllTheProviders({
    children,
    queryClient = createTestQueryClient(),
  }) {
    return (
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <Wrapper>{children}</Wrapper>
        </QueryClientProvider>
      </I18nextProvider>
    )
  }

  return {
    AllTheProviders,
    renderWithProviders: (ui) =>
      render(<AllTheProviders>{ui}</AllTheProviders>),
    buildSetupHook:
      (useHook) =>
      (...params) =>
        renderHook(() => useHook(...params), { wrapper: AllTheProviders }),
    renderApp: createRenderApp(AllTheProviders),
  }
}
```

Why a factory and not a package that exports `render` directly? Because the shared package knows nobody's i18n. If it imported an instance, every package would test with the same strings; if each package passed its i18n on every call, every test would repeat the setup. The factory settles in between: **each package calls it once**, in a single file.

## One file per package

Each package has a `testUtils.tsx` with three lines that matter: call the factory, re-export the result and re-export Testing Library.

```tsx
export const { renderWithProviders, buildSetupHook, renderApp } =
  createTestUtils({
    i18n,
    Wrapper: FeatureFlagsProvider,
  })

export * from "@testing-library/react"
```

Re-exporting Testing Library looks like a detail, but it is what gives a test **a single import**: `screen`, `waitFor` and the `render` with providers come from the same place, and nobody imports the bare `render` by mistake.

## An alias instead of the relative path

The last step is an alias, `@test`, set in `tsconfig.json` and `vitest.config.ts`, pointing at the package's own `testUtils`. The test no longer knows where it lives:

```tsx
import { renderWithProviders, screen, waitFor } from "@test"
```

<details class="compare">
<summary>@test</summary>

```tsx
import { waitFor } from "@testing-library/react"
import { screen } from "@testing-library/react"

import { render } from "../../utils/tests"
import { createQueryClient } from "../../../testHelpers"
import { FeatureFlagsProvider } from "../../../testHelpers"
```

</details>

The alias is per package: in each one, `@test` resolves to its own `testUtils`, with its own i18n. And if the factory ever has to become a package that tests import directly, the change is one import name, not hundreds of paths. A lint rule completes the picture, warning when a test imports through a relative path or straight from `@testing-library/react`.

## What you get

- **One test environment.** Fixing the test QueryClient fixes every package.
- **Tests that move without breaking.** Moving a file to another folder doesn't touch its imports.
- **Differences become explicit.** What belongs to one package sits in its `createTestUtils` call, not hidden in a copy of the file.
- **No duplicated `testHelpers`.** There is one right place, and the alias leads to it.

The cost is config: each package needs the alias in TypeScript and in Vitest, and newcomers need to learn that `@test` exists. For a repository with several packages it pays off; for a single app, `testUtils.tsx` with a relative import is enough.

The full code, with tests, is in the [createTestUtils](/snippets/#create-test-utils) snippet, which joins the [test providers](/snippets/#test-providers), [buildSetupHook](/snippets/#build-setup-hook) and [createRenderApp](/snippets/#create-render-app).
