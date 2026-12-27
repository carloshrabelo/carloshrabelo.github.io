---
title: "Controller e render no Select"
description: "Por que separo o que um select faz (estado, foco, teclado, ARIA) de como ele aparece, e como isso acabou com duas cópias da mesma lista sem quebrar quem já usava os componentes."
date: 2025-10-10
tags: [React, Design System, Acessibilidade]
---

Numa biblioteca de componentes é comum existirem dois componentes quase iguais:

- um **Select**, que cuida de tudo: o gatilho, a posição do popup, o valor selecionado e o teclado;
- uma **MenuList**, que só desenha uma lista de itens e é usada em outros lugares, como menus de ação.

Visualmente são a mesma lista. Por dentro, cada um tinha a sua: o Select renderizava os próprios itens, com a própria paginação assíncrona e a própria busca, e a MenuList fazia o mesmo do jeito dela. O resultado era o de sempre com código duplicado: lógica repetida, nomes de props diferentes para a mesma coisa (`isFetching` num, `isLoading` no outro) e cada correção feita duas vezes, quando alguém lembrava.

## Duas camadas

A decisão foi separar as responsabilidades em duas camadas e fazer uma **conter** a outra, não substituí-la:

- **Controller** (o Select): o gatilho, abrir e fechar, o foco, a posição e a acessibilidade do conjunto.
- **Render** (a MenuList): desenhar os itens, os dados assíncronos, criar um item a partir da busca e navegar entre os itens pelo teclado.

```tsx
export function Select({ options, value, onChange, isLoading }: SelectProps) {
  const [open, setOpen] = useState(false)
  // …gatilho, posição e foco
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
<summary>MenuList como render</summary>

```tsx
export function Select({
  options,
  value,
  onChange,
  isLoading,
  onScrollToEnd,
}: SelectProps) {
  const [open, setOpen] = useState(false)
  // …gatilho, posição e foco: só o que é do controller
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

A MenuList virou a fonte única da renderização da lista: o que ela ganha, o Select ganha junto, e o comportamento é o mesmo usada sozinha ou dentro do Select.

## Em fases, sem quebrar ninguém

Trocar a lista de dentro do Select de uma vez seria arriscado: ele estava em muitas telas. A integração foi feita em quatro fases, cada uma entregável sozinha:

1. **Refatorar a MenuList e dar a ela o assíncrono do Select.** `onScrollToEnd` para paginar, e os nomes alinhados: `isFetching` vira `isLoading`, `styleOverrides` vira `className`.
2. **Teclado.** ↑ e ↓ navegam, Enter e Espaço selecionam, ← e → abrem e fecham grupos, com os papéis ARIA e o foco. O comportamento que só o Select tinha passou para a lista.
3. **Tipos e criação.** Um tipo de dados compartilhado pelos dois, e a opção "Criar" a partir da busca, que antes só o Select tinha.
4. **Integração.** O Select passa a renderizar a MenuList. A API pública dele não muda: as props antigas continuam aceitas e são traduzidas por dentro.

O que sai da API antiga vira uma tabela de migração: a paginação passa a ser `onScrollToEnd`, o "ainda há páginas" fica com quem chama, e o skeleton é responsabilidade da lista.

## O custo

Os dois componentes passam a evoluir juntos: uma mudança na MenuList chega ao Select. É o preço de ter uma fonte só, e é por isso que melhorias como virtualização ou animação começam na lista.

## O passo seguinte: um controller sem markup

Levando a ideia ao limite, o controller nem precisa ser um componente. O estado (aberto, opção destacada, valor controlado ou não), o teclado e os atributos ARIA cabem num hook que devolve getters de props, e cada render decide só a aparência: um select de formulário e um menu de ordenação usam o mesmo hook. O código, com testes, está no snippet [useSelect](/pt/snippets/#use-select).

Os nomes que esse controller usa (`value`, `onChange(value)`, `open`) vêm das [convenções de API de componente](/pt/blog/component-api-conventions/).
