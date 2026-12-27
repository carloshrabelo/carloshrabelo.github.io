---
title: "Uma convenção para hooks de API"
description: "Chaves hierárquicas criadas por uma fábrica, um módulo por recurso, tipos só do schema gerado e a assinatura (id, params, options): as quatro regras que adotei para os hooks de API e por que um guia que não escolhe nunca é seguido."
date: 2026-08-12
tags: [TanStack Query, Arquitetura, TypeScript]
---

Num monorepo grande, encontrei três jeitos de escrever uma chave do TanStack Query convivendo ao mesmo tempo:

| Origem                 | Formato da chave                                          |
| ---------------------- | --------------------------------------------------------- |
| Hooks antigos          | `[getRoles(params)]`, uma URL inteira                     |
| O guia de queries      | `[ACCOUNT_USERS, params]`, caminho e parâmetros           |
| Os domínios mais novos | `["admin", "accounts", "users", id, params]`, hierárquica |

O guia existia e não foi adotado. Não porque estivesse errado, mas porque **deixou a pergunta da chave em aberto**: oferecia um formato "atual" e um "legado" sem decidir. Cada domínio respondeu por conta própria, e as respostas divergiram.

Um formato de chave não é escolha de arquivo. O valor dele está em um prefixo casar entre hooks escritos por pessoas diferentes em épocas diferentes, então ele só paga se todo mundo usar o mesmo.

## Um princípio, quatro regras

> Deixar a superfície da API explícita, previsível e verificável por máquina.

| Princípio               | Regra                                                                              | O que isso também decide                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Identidade do cache** | Chaves semânticas e hierárquicas, criadas por uma fábrica. Nunca uma URL.          | A lista infinita tem um ramo próprio, nunca dividido com o `useQuery`                               |
| **Dono**                | Um módulo por recurso: `endpoints`, `keys`, `types`, `index`, um hook por arquivo. | Uma fonte por caminho, por chave e por tipo, e os mocks importam os mesmos `endpoints` que os hooks |
| **Verdade da API**      | Todo tipo de requisição e resposta é um apelido do schema gerado.                  | Um tipo de payload escrito à mão é tratado como defeito                                             |
| **Consumo**             | Assinatura `(id, params, options)`, com o id separado dos filtros.                 | Argumentos entram, dados saem: o hook não lê o roteador nem mostra avisos                           |

A terceira coluna não é regra extra. É o que cada princípio já implica quando aplicado.

## A fábrica de chaves

```ts
export const usersKeys = {
  all: ["users"] as const,
  lists: () => [...usersKeys.all, "list"] as const,
  list: (params?: Partial<GetUserListParams>) =>
    [...usersKeys.lists(), ...(params ? [params] : [])] as const,
  infinite: (params?: Partial<GetUserListParams>) =>
    [...usersKeys.all, "infinite", ...(params ? [params] : [])] as const,
  detail: (id?: string, params?: Partial<GetUserParams>) =>
    [...usersKeys.all, id, ...(params ? [params] : [])] as const,
  roles: (id?: string) => [...usersKeys.all, "roles", id] as const,
}
```

<details class="compare">
<summary>usersKeys</summary>

```ts
// Without the factory: the URL is the key, written again at every call site.
useQuery({
  queryKey: [`/api/v2/users?page_number=1&page_size=25&search=${search}`],
  queryFn: () =>
    request<UserPage>(
      `/api/v2/users?page_number=1&page_size=25&search=${search}`
    ),
})

// Invalidating "every list" means matching strings, and it also sweeps
// /api/v2/users/42, the details, because the prefix is the same.
queryClient.invalidateQueries({
  predicate: (query) => String(query.queryKey[0]).startsWith("/api/v2/users"),
})
```

</details>

Desligue o switch para ver o que a fábrica substitui: a URL como chave, repetida em cada chamada, e uma invalidação por prefixo de string que também apaga os detalhes.

| Regra                                         | Por quê                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| Tudo parte de uma tupla `all`                 | Invalidar o recurso inteiro é uma chamada                               |
| O segmento do sub-recurso vem **antes** do id | `[...all, "roles", id]` permite varrer "os papéis de todos os usuários" |
| Params por último, tipados pelo schema        | `Partial<GetUserListParams>`, não `Record<string, string>`              |
| Params só quando existem                      | Sem params e `{}` dão a mesma chave                                     |
| Um seletor por formato de query               | A lista infinita tem o seu ramo                                         |
| Nenhum caminho na chave                       | Se precisa da URL, chame o endpoint                                     |

A ordem do segmento tem custo: ganha-se a varredura entre entidades ("a lista de usuários de todas as contas") e perde-se a varredura por entidade ("tudo desta conta"), que passa a ser invalidada sub-recurso por sub-recurso. Registrei isso como decisão, porque muda comportamento, não só formato.

## O bug que o guia antigo recomendava

Para listas infinitas, o guia dizia para "seguir o mesmo padrão de chave das queries normais". Lido ao pé da letra, a mesma chave, isso é uma colisão: o `useQuery` guarda `T` e o `useInfiniteQuery` guarda `InfiniteData<T>`. O hook que monta depois sobrescreve o formato do outro, que passa a ler uma estrutura que não entende. Isso foi para produção e teve de ser corrigido. Daí o ramo `infinite` separado.

## Os nomes

`use<Verbo><Entidade>`, com o verbo logo depois de `use`, dizendo a **ação**, não o método HTTP, de uma lista fechada:

| Verbo      | Para                              | Exemplo                               |
| ---------- | --------------------------------- | ------------------------------------- |
| `Get`      | ler um, ou uma coleção            | `useGetUser(id)` · `useGetUserList()` |
| `Infinite` | leitura paginada por rolagem      | `useInfiniteUserList()`               |
| `Create`   | POST                              | `useCreateUser()`                     |
| `Update`   | PATCH                             | `useUpdateUser(id)`                   |
| `Replace`  | PUT                               | `useReplaceUserRoles(id)`             |
| `Delete`   | DELETE                            | `useDeleteUser(id)`                   |
| `Cache`    | escrever no cache, sem requisição | `useCacheUsers()`                     |

O que não é CRUD usa o verbo do domínio (`useAssignUsersToRole`). A entidade fica no singular para um e ganha o sufixo `List` para uma coleção.

## O argumento options

Todo hook recebe `options` por último e repassa para o TanStack:

- **Omite o que o hook controla**: `queryKey` e `queryFn`, e na lista infinita também `initialPageParam`, `getNextPageParam` e `select`.
- **Tipa a chave no quarto genérico** (`ReturnType<typeof usersKeys.detail>`), para uma mudança de formato aparecer na assinatura do próprio hook.
- **É espalhado antes da configuração estrutural**, então quem chama não sobrescreve o que é do hook. Padrões ajustáveis (`staleTime`, `placeholderData`) ficam antes do spread e continuam trocáveis.
- **O `enabled` é combinado, nunca substituído.** Um hook que busca por id se protege contra id vazio; sem isso, uma chamada vira `/users/undefined`.

```ts
export const useGetUser = <TData = User>(
  id: string | undefined,
  params?: GetUserParams,
  { enabled = true, ...options }: Options<TData> = {}
) =>
  useQuery({
    ...options,
    queryKey: usersKeys.detail(id, params),
    queryFn: ({ signal }) =>
      request<User>(buildUrl(usersEndpoints.detail(id!), { ...params }), {
        signal,
      }),
    enabled: Boolean(id) && enabled,
  })
```

## Hooks puros

Um hook de API não lê o roteador (com exceção de página e tamanho em hooks de lista), não mostra notificação e não navega. É a regra com maior alcance, porque move trabalho para quem chama: cada tela que usava uma mutação que mostrava o próprio aviso passa a dizer o que o usuário vê. É o lugar certo para isso, e é mais código em mais arquivos, pelo menos no começo.

## O que a migração encontrou

Migrar um conjunto de recursos para a convenção revelou defeitos reais, que as regras tornam mais difíceis de repetir:

- um tipo escrito à mão marcava como obrigatório um campo que a resposta nunca traz;
- a chave `list` era um apelido literal de `all`, então invalidar "as listas" varria o recurso inteiro;
- faltava a proteção do `enabled`, e uma tela pedia `/accounts/undefined/users`;
- um hook exigia o payload inteiro para ler um campo, e cinco telas montavam objetos que não tinham;
- o mesmo schema era gerado em dois pacotes por scripts independentes, e as cópias já divergiam.

## Custos, e o que não prometo

**Custos:** mais arquivos (um recurso sai de três arquivos compartilhados para uma pasta), mais indireção (a URL vem de `endpoints.ts` e a chave de uma fábrica), convenções que o compilador não confere (a lista de verbos, a ordem do spread), dois formatos convivendo durante a transição, e uma ordem de segmento errada muda o alcance de uma invalidação sem fazer barulho.

**Não prometo** ganho de desempenho, de tamanho de bundle nem menos requisições. O que se compra é correção e menor custo de manutenção. Nas migrações feitas, o código diminuiu.

## Adoção

1. Hooks novos seguem a convenção a partir da aprovação.
2. Quem mexe num hook existente o traz para o padrão, mas não os vizinhos, que é como revisões emperram.
3. Um recurso migra inteiro, na ordem das dependências: tipos gerados, endpoints, fábrica de chaves, divisão do módulo, assinaturas, nomes.
4. Desvios são escritos numa lista de _desvios conhecidos_, com o motivo. É essa lista que impede o padrão de virar aspiração.

O código completo do recurso está nos [snippets de TanStack Query](/pt/snippets/#users-service). Os próximos passos ficaram como hipóteses: fábricas de hooks (`useApi`) ou gerar hooks e mocks direto do schema com o [Orval](https://orval.dev/), comparando as duas opções antes de construir qualquer uma.
