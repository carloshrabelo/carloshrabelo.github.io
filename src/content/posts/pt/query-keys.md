---
title: "Chaves de query: o endpoint primeiro, os parâmetros depois"
description: "Por que troquei chaves montadas com a URL inteira por [endpoint, params]: invalidar fica simples, o devtools fica legível e a mesma busca não vira duas entradas no cache."
date: 2025-07-30
tags: [TanStack Query, TypeScript]
---

No TanStack Query, a chave é o que identifica um dado no cache. É por ela que a biblioteca decide se já tem a resposta, se ela está velha, o que deduplicar e o que apagar depois de uma mutação. Uma chave mal pensada não quebra nada no primeiro dia, mas vai cobrando juros.

## O padrão que eu evito: a URL como chave

É comum começar assim:

```ts
const usersUrl = (params?: string) => `/api/users${params ? `?${params}` : ""}`

useQuery({
  queryKey: [usersUrl(params)],
  queryFn: () => fetch(usersUrl(params)).then((r) => r.json()),
})
```

Os problemas aparecem com o tempo:

- **Invalidar fica tudo ou nada.** A chave só bate pela string exata. Para atualizar todas as listas de usuários depois de um cadastro, não há um prefixo comum para mirar.
- **A mesma busca vira duas entradas.** `?page=1&size=25` e `?size=25&page=1` são a mesma busca, mas strings diferentes. Codificação de espaço e acento cria mais duplicatas.
- **O devtools fica ilegível**, com uma linha por URL inteira.

## O padrão que eu uso: `[endpoint, params]`

```ts
export const endpoints = {
  users: {
    list: "/api/users",
    detail: (id: string) => `/api/users/${id}`,
  },
} as const

export const useGetUsers = (filters: UserFilters) => {
  const params = buildParams(filters, {
    alias: { search: "q" },
    paginated: true, // number/size → page_number/page_size, with defaults
  })

  return useQuery({
    queryKey: [endpoints.users.list, params],
    queryFn: () => request<Page<User>>(buildUrl(endpoints.users.list, params)),
  })
}
```

O primeiro item é o caminho do endpoint, vindo de um objeto `endpoints` por serviço. O segundo é o objeto de parâmetros, já normalizado. Com isso:

- **Cada combinação de parâmetros é uma entrada**, e o TanStack compara o objeto por valor, então a ordem das propriedades não importa.
- **Invalidar tem dois níveis naturais**: `[endpoints.users.list]` atualiza todas as buscas do endpoint, e `[endpoints.users.list, params]` só aquela.
- **A chave e a URL saem do mesmo objeto.** O `params` que vai na chave é o mesmo que vira query string, então as duas nunca divergem.

## Normalizar antes de usar

O passo que mais evita bugs é normalizar os parâmetros antes de montar a chave: tirar `undefined`, `null` e strings vazias, aplicar valores padrão e renomear para os nomes da API. Uso o [buildParams](/pt/snippets/#build-params) para isso, com `alias` para os nomes da API e `paginated` para a página e o tamanho. Ele também ordena as chaves, então a query string sai igual não importa a ordem em que os filtros foram escolhidos.

Sem isso, `{ search: "" }` e `{}` viram duas entradas no cache para a mesma busca, e a tela mostra um loading que não precisava existir.

## Mutações usam os mesmos endereços

O objeto `endpoints` não serve só para as chaves: as mutações montam a URL com ele. O PATCH de um usuário vai para `endpoints.users.detail(id)`, o mesmo endereço que é a chave do detalhe, e no fim invalida `[endpoints.users.list]`:

```ts
useMutation({
  mutationFn: ({ id, ...changes }: UserChanges) =>
    request<User>(endpoints.users.detail(id), {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
  onSuccess: (user) => {
    queryClient.setQueryData([endpoints.users.detail(user.id)], user)
    return queryClient.invalidateQueries({ queryKey: [endpoints.users.list] })
  },
})
```

Buscar, editar e invalidar passam a falar do mesmo endereço, escrito num lugar só. Mudar um caminho no backend é mudar uma linha. Mostro o serviço completo nos snippets, a partir de [useGetUsers e useGetUser](/pt/snippets/#query-keys).
