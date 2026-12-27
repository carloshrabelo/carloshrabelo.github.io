---
title: "Um nome por conceito: convenções de API de componente"
description: "Como escolho o nome e o formato de cada prop numa biblioteca de componentes, para que quem conhece um componente consiga adivinhar o próximo: booleanos de estado, pares controlados, callbacks, aparência em eixos separados e uma migração sem quebrar ninguém."
date: 2026-12-10
tags: [React, Design System, Arquitetura]
---

Uma biblioteca de componentes cresce um componente por vez, e cada um escolhe os nomes que fazem sentido naquele dia. Depois de alguns anos, o mesmo conceito aparece de cinco jeitos:

| Conceito      | Nomes que convivem                                                        |
| ------------- | ------------------------------------------------------------------------- |
| Carregando    | `isLoading`, `loading`, `isFetching`, `isSubmitting`, `variant="loading"` |
| Desativado    | `disabled`, `isDisabled`, `isNextDisabled`                                |
| Aberto        | `open`, `isOpen`, `expanded`, `collapsed` (que é o contrário)             |
| Valor inicial | `defaultValue`, `initialValue`, `initialState`                            |
| Fechar ✕      | `onClose`, `onDismiss`, `onRemove`                                        |

Cada nome tem um precedente, então nenhum parece errado. O custo aparece em três lugares: quem usa a biblioteca precisa consultar as props de cada componente, porque conhecer um não ensina nada sobre o próximo; quem revisa não consegue dizer se um nome novo está certo; e um agente de IA copia o primeiro precedente que encontra.

## A regra para escolher

A decisão foi ter **um nome por conceito na biblioteca toda**, escolhido sempre na mesma ordem:

1. Uma regra que o time já combinou ganha (por exemplo, `isLoading` e callbacks com `on`).
2. Senão, o nome que as bibliotecas de referência (MUI e Ant Design) compartilham.
3. Senão, o que encaixa melhor entre os dois, com o motivo escrito.
4. Senão, o nome que a maioria dos componentes já usa.

A ordem importa mais que cada escolha: um nome novo é conferido contra ela, e o PR diz qual regra usou. Adotar uma biblioteca externa inteira também resolveria a inconsistência, mas traria sistemas que não existem aqui e contrariaria regras que o time já tinha.

## Booleanos de estado: o nome do atributo HTML

Um estado é um adjetivo sem prefixo e, quando existe um atributo HTML para ele, usa o nome e o significado do atributo: `disabled`, `selected`, `required`, `open`, `expanded`. A única exceção é `isLoading`, que já era regra.

Duas armadilhas somem com isso. A polaridade invertida: `collapsed` (verdadeiro = fechado) ao lado de `expanded` vira só `expanded`; `renderIntoPortal` (padrão verdadeiro) e `noPortal` viram `disablePortal`, com padrão falso. E o `variant` usado como estado: `variant="selected"` não combina com nada, `selected` combina com tudo.

`isLoading` é um só, e o componente decide o que mostrar a partir dos dados: sem itens, um skeleton; com itens, um "carregando mais".

## Valores e callbacks

- Um valor controlado é `value`, com `defaultValue` para começar sem controle. Um check é `checked` / `defaultChecked`; um popup, `open` / `defaultOpen`. `initialValue` vira `defaultValue`.
- Todo callback é `on` + evento. `onChange` recebe **o valor primeiro**: `onChange(value, event?)`, porque ler o valor é o caso comum.
- Um segundo valor tem o próprio callback: `onPageSizeChange`, `onRowSelectionChange`.
- Fechar é `onClose`. Um disclosure avisa com `onExpandedChange(expanded)`, não `onToggle`, que é um evento nativo do `<details>`.
- `onClick` sempre recebe o evento.

Essa última é um caso da regra mais geral: **uma prop nunca redefine um atributo nativo com outro significado**. Um `onClick` que recebe um booleano, um `title` que é o cabeçalho e não o texto, um `type="dismiss"` que briga com o `type` do botão: cada um ensina algo errado sobre o HTML.

```tsx
<Switch isOn={notify} onClick={(isOn) => setNotify(isOn)} />
<Accordion collapsed={!open} onToggle={setOpen} />
<TextField initialValue="" hasWarning warning="Required" onChange={(name, value) => save(value)} />
```

<details class="compare">
<summary>uma convenção</summary>

```tsx
<Switch checked={notify} onChange={setNotify} />
<Accordion expanded={open} onExpandedChange={setOpen} />
<TextField defaultValue="" error errorMessage="Required" onChange={(value) => save(value)} />
```

</details>

## Campos de formulário, estilo e atributos

Todo campo de formulário recebe as mesmas props para rótulo e mensagens: `label`, `caption`, `helperText`, `error`, `errorMessage`, `optionalLabel` e `required`. Os ids e o `aria-describedby` são trabalho do campo, não de quem usa, e ficam num wrapper `Field` compartilhado.

A raiz de todo componente espalha as demais props e aceita `className`; o tipo das props estende os atributos HTML do elemento raiz. Isso dá `data-testid` e `aria-*` de graça. Uma parte interna se estiliza por `styles={{ parte }}`, em vez de um `styleOverrides` com cinco formatos diferentes.

O nome do componente diz o que ele é, não como foi feito: sufixos como `*Entry`, `*View` e `*DropDown` saem, e entra o termo comum na web (`Input`, `Tabs`, `Menu`).

## Aparência em eixos separados

O mesmo raciocínio vale para a aparência. Quando `variant` pode ser ênfase, estado, status ou até outro componente, um card selecionado, secundário e com erro não tem como ser escrito. A solução é **uma prop por eixo**, cada uma com um significado:

- `variant` é a ênfase: `primary | secondary | tertiary`.
- `color` é o status: `success | info | warning | error`. Perigo é `color="error"`, não `variant="delete"`.
- `size` usa uma escala só, `xs`–`xl`, e cada componente aceita o subconjunto que existe no design. Dois valores nunca renderizam o mesmo tamanho.
- A posição de algo flutuante é `placement` (`bottom-end`), no lugar de `position`, `expandLeft` e `reverse`.

Os eixos combinam livremente (`variant="secondary" color="error" selected`) e cada um mapeia para uma propriedade com o mesmo nome no Figma, então o handoff é um para um.

Na mesma linha, componentes parecidos ganham uma regra de escolha. Quatro "etiquetas arredondadas" viram duas: **a pessoa age sobre ela? Chip. Senão, Badge.** O círculo de contagem vira um componente próprio.

## Migrar sem quebrar

Renomear tudo de uma vez quebraria quem usa a biblioteca. Cada troca segue os mesmos passos:

1. O nome novo entra ao lado do antigo, que continua funcionando com `/** @deprecated Use 'novoNome' */`. Quando os dois chegam, o novo ganha.
2. Sai numa versão minor.
3. O `@deprecated` risca cada uso antigo no editor, e quem usa migra no seu ritmo.
4. O nome antigo sai na próxima major, e as remoções vão juntas, com uma lista de migração no changelog.

A ordem começa pelos campos de formulário, que têm mais conflitos e compartilham as props novas, e segue um componente por PR para a revisão ficar pequena.

## O que se ganha

- Quem conhece um componente adivinha as props do próximo.
- A maioria dos nomes é a que se conhece de MUI e Ant, então é familiar para quem chega.
- Revisores e agentes de IA têm uma regra escrita para conferir, não vários precedentes.

O controller do select, que mostro em [Controller e render no Select](/pt/blog/select-controller-render/), já segue essa convenção: `value`, `onChange(value)` e `open`.
