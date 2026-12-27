---
title: "Um utilitário de testes por app, não um por pasta"
description: "Por que troquei os arquivos de helpers de teste copiados entre pacotes por uma fábrica, createTestUtils, que cada app configura uma vez, e um alias que acaba com os imports relativos."
date: 2026-01-15
tags: [Testes, Testing Library, Arquitetura]
---

Num monorepo com vários pacotes, todo pacote acaba com o seu `utils/tests.tsx`: um `render` que envolve o componente nos providers, um `buildSetupHook`, um QueryClient de teste. Começa como uma cópia do arquivo de outro pacote e, seis meses depois, já são versões diferentes. Alguns pacotes ainda têm um `testHelpers.tsx` ao lado, com metade das mesmas funções, e cada teste importa de um dos dois:

```tsx
import { waitFor } from "@testing-library/react"

import { render } from "../../utils/tests"
import { createQueryClient } from "../../../testHelpers"
```

Os problemas aparecem aos poucos:

- **Cada pacote testa num ambiente um pouco diferente.** Um corrige o `retry` do QueryClient, os outros não ficam sabendo.
- **Mover um teste quebra os imports.** O caminho relativo depende de quantas pastas há até `utils`, e o diff de uma mudança de pasta fica cheio de ruído.
- **Ninguém sabe qual arquivo é o certo.** Com `utils/tests` e `testHelpers` lado a lado, a mesma função existe duas vezes.

## O que muda entre pacotes, e o que não muda

Olhando as cópias lado a lado, a maior parte do código era igual. O que de fato mudava era pouco: **a instância de i18n** (cada pacote tem os seus namespaces e textos) e **um ou outro provider extra**, como flags de funcionalidade ou tema.

Isso pede uma fábrica: o código comum mora num lugar só, e o que muda entra como configuração.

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

Por que uma fábrica e não um pacote que exporta `render` direto? Porque o pacote compartilhado não conhece o i18n de ninguém. Se ele importasse uma instância, todos os pacotes testariam com os mesmos textos; se cada pacote passasse o i18n a cada chamada, todo teste repetiria a configuração. A fábrica resolve no meio: **cada pacote chama uma vez**, num arquivo só.

## Um arquivo por pacote

Cada pacote tem um `testUtils.tsx` com três linhas que importam: chamar a fábrica, reexportar o resultado e reexportar o Testing Library.

```tsx
export const { renderWithProviders, buildSetupHook, renderApp } =
  createTestUtils({
    i18n,
    Wrapper: FeatureFlagsProvider,
  })

export * from "@testing-library/react"
```

Reexportar o Testing Library parece detalhe, mas é o que deixa um teste com **um import só**: `screen`, `waitFor` e o `render` com providers vêm do mesmo lugar, e ninguém importa o `render` cru por engano.

## Um alias no lugar do caminho relativo

O último passo é um alias, `@test`, configurado no `tsconfig.json` e no `vitest.config.ts`, que aponta para o `testUtils` do próprio pacote. O teste deixa de saber onde está:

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

O alias é por pacote: em cada um, `@test` resolve para o seu próprio `testUtils`, com o seu i18n. E se um dia a fábrica precisar virar um pacote que os testes importam direto, a troca é de um nome de import, não de centenas de caminhos. Uma regra de lint completa o quadro, avisando quando um teste importa por caminho relativo ou direto do `@testing-library/react`.

## O que se ganha

- **Um ambiente de teste só.** Corrigir o QueryClient de teste corrige todos os pacotes.
- **Testes que se movem sem quebrar.** Mudar um arquivo de pasta não toca nos imports.
- **As diferenças ficam explícitas.** O que é próprio de um pacote está na chamada de `createTestUtils`, não escondido numa cópia do arquivo.
- **Nada de `testHelpers` duplicado.** Há um lugar certo, e o alias leva até ele.

O custo é configuração: cada pacote precisa do alias no TypeScript e no Vitest, e quem chega ao projeto precisa aprender que `@test` existe. Para um repositório com vários pacotes, vale; para um app só, o `testUtils.tsx` com um import relativo já resolve.

O código completo, com testes, está no snippet [createTestUtils](/pt/snippets/#create-test-utils), que junta os [providers de teste](/pt/snippets/#test-providers), o [buildSetupHook](/pt/snippets/#build-setup-hook) e o [createRenderApp](/pt/snippets/#create-render-app).
