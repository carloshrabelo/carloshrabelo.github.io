---
title: "Padrões para a API com TanStack Query"
description: "Hooks de mutação que aceitam as opções do TanStack sem perder a lógica de cache, helpers que atualizam detalhe e listas de uma vez, e edição em massa que sobrevive a falhas parciais."
date: 2026-08-03
tags: [TanStack Query, Arquitetura, TypeScript]
---

Boa parte de um front-end é tabela e formulário: listar usuários, editar um, desativar vários, trocar papéis em massa. Cada ação mexe em dados que aparecem em vários lugares ao mesmo tempo, como a linha da tabela, a página de detalhe e o contador no topo. Estes são os padrões que uso para que tudo continue em sincronia sem refazer buscas à toa.

## Uma pasta por domínio, agregada na raiz

```
api/
  const.ts          BASE = "/api/v2"
  endpoints.ts      junta os endpoints de cada domínio
  keys.ts           junta as chaves de cada domínio
  users/
    endpoints.ts  keys.ts  types.ts  index.ts
    useGetUser.ts       useGetUser.test.ts
    useUpdateUser.ts     useUpdateUser.test.ts
    useBulkUpdateUsers.ts
    useCacheUsers.ts
  teams/
  audit/
```

Cada domínio tem os mesmos arquivos (veja [uma pasta por serviço](/pt/blog/api-structure/)), e a raiz só agrega:

```ts
// users/endpoints.ts
export const usersEndpoints = {
  list: `${BASE}/users`,
  detail: (id: string) => `${BASE}/users/${id}`,
  roles: (id: string) => `${BASE}/users/${id}/roles`,
} as const

// endpoints.ts
export const api = {
  users: usersEndpoints,
  teams: teamsEndpoints,
  audit: auditEndpoints,
} as const
```

As chaves vêm de uma fábrica por recurso (`usersKeys`), hierárquica e sem URLs; os motivos estão em [uma convenção para hooks de API](/pt/blog/api-hooks-convention/). Cada teste fica ao lado do hook que testa.

## Hooks de mutação que aceitam opções sem perder o cache

Quem usa `useUpdateUser` às vezes precisa reagir ao resultado: fechar um modal, mostrar um aviso, registrar um evento. Se o hook aceitar `onSuccess` e `onError` e simplesmente repassar para o `useMutation`, o callback de quem chama **substitui** a lógica de cache do hook. A solução é aceitar as opções do TanStack, menos o `mutationFn`, espalhá-las **antes** da configuração do hook (para nada do hook ser sobrescrito) e **compor** os callbacks: primeiro o do hook, depois o de quem chamou.

```ts
type Options = Omit<
  UseMutationOptions<User, Error, UserChanges, User | undefined>,
  "mutationFn"
>

export function useUpdateUser(
  id: string,
  { onMutate, onError, onSettled, ...options }: Options = {}
) {
  const queryClient = useQueryClient()
  const { updateUser, syncLists } = useCacheUsers()

  return useMutation({
    ...options, // before: hook-owned fields can't be overridden
    mutationFn: (changes) =>
      typedFetch<User>(usersEndpoints.detail(id), {
        method: "PATCH",
        body: JSON.stringify(changes),
      }),
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey: usersKeys.detail(id) })
      const previous = queryClient.getQueryData<User>(usersKeys.detail(id))
      updateUser({ id, ...changes }) // otimista
      await onMutate?.(changes)
      return previous
    },
    onError: (error, changes, previous) => {
      queryClient.setQueryData(usersKeys.detail(id), previous) // desfaz
      onError?.(error, changes, previous)
    },
    onSettled: (user, error, changes, previous) => {
      if (user) syncLists([user])
      onSettled?.(user, error, changes, previous)
    },
  })
}
```

Quem chama ganha a interface completa do TanStack (`useUpdateUser(id, { onSuccess: closeModal })`), e o cache continua correto não importa o que seja passado.

## Um helper de cache por recurso

Um usuário editado aparece na página de detalhe (às vezes em mais de uma variação, com e sem papéis) e em todas as listas já carregadas, de qualquer filtro e página. Em vez de espalhar `setQueryData` pelos hooks, junto essas atualizações num helper:

```ts
export function useCacheUsers() {
  const queryClient = useQueryClient()

  /** Atualiza o detalhe em todas as variações (exact: false pega chaves com parâmetros). */
  const updateUser = useCallback(
    ({ id, ...changes }: Partial<User> & { id: string }) =>
      queryClient.setQueriesData<User>(
        { queryKey: usersKeys.detail(id), exact: false },
        (user) => (user ? { ...user, ...changes } : user)
      ),
    [queryClient]
  )

  /** Troca os usuários alterados dentro de todas as listas carregadas, sem refazer a busca. */
  const syncLists = useCallback(
    (updated: User[]) => {
      const byId = new Map(updated.map((user) => [user.id, user]))
      queryClient.setQueriesData<UserPage>(
        { queryKey: usersKeys.lists(), exact: false },
        (page) =>
          page
            ? {
                ...page,
                items: page.items.map((user) => ({
                  ...user,
                  ...byId.get(user.id),
                })),
              }
            : page
      )
      updated.forEach((user) => updateUser(user))
    },
    [queryClient, updateUser]
  )

  return { updateUser, syncLists }
}
```

A tabela reflete a edição na hora, com a resposta do servidor, sem uma nova requisição. Invalidar continua sendo a saída para o que o helper não sabe calcular, como a posição de um usuário numa lista ordenada.

## Edição em massa com falha parcial

Desativar 30 usuários de uma vez, quando a API só tem o PATCH individual, são 30 requisições. Se uma falhar, `Promise.all` rejeita tudo e a tela desfaz as 29 que deram certo. Com `Promise.allSettled`, cada uma tem o seu resultado:

```ts
mutationFn: async (patches: UserPatch[]) => {
  const results = await Promise.allSettled(
    patches.map(({ id, ...changes }) =>
      typedFetch<User>(usersEndpoints.detail(id), { method: "PATCH", body: JSON.stringify(changes) }),
    ),
  )
  const saved = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []))
  // Só é erro se nada foi salvo.
  if (!saved.length) throw (results[0] as PromiseRejectedResult).reason
  return saved
},
onSettled: (saved = [], _error, patches, previous) => {
  const savedIds = new Set(saved.map((user) => user.id))
  const failed = patches.filter((patch) => !savedIds.has(patch.id))
  // Desfaz só quem falhou e avisa a tela, que pode oferecer "tentar de novo" para eles.
  previous?.filter(({ id }) => !savedIds.has(id)).forEach(({ id, data }) =>
    queryClient.setQueryData(usersKeys.detail(id), data),
  )
  if (failed.length) onFailure?.(failed)
  syncLists(saved)
},
```

O usuário vê "28 de 30 desativados" com a opção de tentar de novo para os dois que falharam, em vez de um erro genérico e nenhuma mudança.

## Documentar a dívida no próprio código

Nem tudo fica uniforme de primeira. Quando duas chaves têm formatos diferentes por razões históricas, deixo um comentário no arquivo de chaves explicando o porquê e como seria o formato certo. Quem mexer depois não "corrige" uma metade e quebra a invalidação da outra, e a dívida fica visível para virar tarefa.
