---
title: "Juntando requisições com batch loading"
description: "Quando muitos componentes pedem um usuário cada, nem buscar todos nem uma requisição por id funcionam bem. Um batch loader junta os pedidos do mesmo instante numa requisição só."
date: 2025-07-28
tags: [TanStack Query, DataLoader, Performance]
---

Uma tabela de registros mostra, em cada linha, quem fez a última alteração. A API devolve só o id do usuário (`modifiedBy: "u-42"`), e o nome precisa vir de outro endpoint. Parece um detalhe, mas é aí que muitas telas ficam lentas ou instáveis.

## As duas saídas óbvias, e por que não servem

**Buscar todos os usuários de uma vez.** Uma requisição só, e cada linha procura o nome na lista. Funciona com 50 usuários. Com 5.000, a resposta fica pesada, o limite de paginação precisa subir a cada mês e a tela paga por dados que nunca mostra.

**Uma requisição por linha.** Cada célula chama `useUser(id)`, que busca `/api/users/u-42`. Uma tabela de 100 linhas dispara até 100 requisições ao mesmo tempo. Quanto mais requisições, maior a chance de uma falhar, e as respostas chegam em qualquer ordem, o que abre espaço para condições de corrida.

O que eu quero está no meio: **uma requisição, só com os usuários que a tela precisa**.

## Batch loading

A ideia vem do [DataLoader](https://github.com/graphql/dataloader): cada componente continua pedindo um id (`loader.load("u-42")`), mas o loader espera o fim do tick atual, junta todos os ids pedidos nesse intervalo e faz uma chamada só, com todos eles. Depois devolve a cada pedido a sua parte.

```ts
import DataLoader from "dataloader"

import { usersEndpoints } from "./endpoints"

type User = { id: string; name: string }

const MAX_IDS = 50 // o backend recusa listas maiores

export const userLoader = new DataLoader<string, User | null>(
  async (ids) => {
    const valid = ids.filter((id) => id.trim())
    if (!valid.length) return ids.map(() => null)

    const params = new URLSearchParams({
      ids: valid.join(","),
      size: String(valid.length),
    })
    const response = await fetch(`${usersEndpoints.list}?${params}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { items } = (await response.json()) as { items: User[] }

    // A resposta pode vir em qualquer ordem e sem alguns ids:
    // o DataLoader exige um resultado por id, na ordem pedida.
    const byId = new Map(items.map((user) => [user.id, user]))
    return ids.map((id) => byId.get(id) ?? null)
  },
  { maxBatchSize: MAX_IDS, cache: false }
)
```

Três detalhes fazem diferença:

- **A ordem é a do pedido**, não a da resposta. O DataLoader casa resultados por posição, então o mapa por id é obrigatório.
- **Quem não existe vira `null`**, não um erro. Um usuário apagado não pode derrubar a tabela inteira.
- **`maxBatchSize`** divide o lote quando o backend tem limite de ids por chamada. Cem pedidos viram duas requisições de 50, e não cem.

## E o cache?

O DataLoader tem cache próprio, mas o app já tem o do TanStack Query, com tempo de validade, invalidação e devtools. Dois caches para o mesmo dado é pedir dado desatualizado. Por isso desligo o do loader (`cache: false`) e deixo cada usuário numa query própria:

```ts
import { queryOptions, useQuery } from "@tanstack/react-query"

export const userQuery = (id: string) =>
  queryOptions({
    queryKey: usersKeys.detail(id),
    queryFn: () => userLoader.load(id),
    staleTime: 10 * 60_000,
  })

export const useUser = (id: string) => useQuery(userQuery(id)).data
```

<details class="compare">
<summary>userLoader</summary>

```ts
import { queryOptions, useQuery } from "@tanstack/react-query"

// Without the loader: one request per row. A table of 50 users makes 50 calls.
export const userQuery = (id: string) =>
  queryOptions({
    queryKey: usersKeys.detail(id),
    queryFn: () => request<User>(usersEndpoints.detail(id)),
    staleTime: 10 * 60_000,
  })

export const useUser = (id: string) => useQuery(userQuery(id)).data
```

</details>

Desligue o switch para ver a mesma query sem o loader: uma requisição por linha.

Cada linha chama `useUser(id)`. O TanStack Query deduplica ids repetidos e não busca de novo o que já está no cache. O que sobra chega ao loader no mesmo tick e vira uma requisição só.

## Ler o cache antes de buscar

Muitas vezes o usuário já está no cache por outro caminho: a tela de usuários carregou uma lista que o inclui. Antes de ir à rede, vale procurar nas listas já carregadas:

```ts
import { useQueryClient } from "@tanstack/react-query"

export function useSelectUser(id: string) {
  const queryClient = useQueryClient()
  return useQuery({
    ...userQuery(id),
    initialData: () =>
      queryClient
        .getQueriesData<{ items: User[] }>({ queryKey: usersKeys.lists() })
        .flatMap(([, page]) => page?.items ?? [])
        .find((user) => user.id === id),
  }).data
}
```

Separo esses hooks de leitura (`useSelect*`) dos hooks de busca (`useGet*`): quem só quer mostrar um nome não precisa lidar com loading nem erro, e o hook decide sozinho se o dado vem do cache, da lista ou do loader.

## Quando usar

Batch loading compensa quando muitos componentes independentes pedem itens do mesmo endpoint e esse endpoint aceita vários ids de uma vez. Se a API não aceita lista de ids, ou se a tela sempre precisa de todos os itens, uma busca paginada comum é mais simples.

O resultado na tabela: de dezenas de requisições (ou uma enorme) para uma ou duas, só com quem aparece na tela, sem condições de corrida e sem mudar a forma como cada célula pede o seu dado.

O loader não depende do TanStack Query: o [batch loader](/pt/snippets/#batch-loader) é só um `new DataLoader` com a função de lote, com cache, e o [useSelectUser](/pt/snippets/#select-user) reaproveita a mesma função de busca com o cache desligado.
