---
title: "Uma pasta por serviço para as chamadas de API"
description: "Como organizo as chamadas de API de um front-end: uma pasta por serviço, endpoints em constantes, tipos gerados do OpenAPI e hooks separados para buscar e para ler o cache."
date: 2026-03-10
tags: [TanStack Query, OpenAPI, Arquitetura]
---

Em um app que conversa com vários serviços de backend, a pergunta "onde fica a chamada que busca os usuários?" deveria ter uma resposta só. Sem um combinado, cada feature cria a sua, com chaves de cache diferentes para o mesmo dado, tipos escritos à mão que envelhecem e URLs montadas de três jeitos.

## A estrutura

```
api/
  users/
    endpoints.ts          caminhos, sem query string
    keys.ts               fábrica de chaves de query
    types.ts              apelidos do schema OpenAPI
    index.ts              a superfície pública do recurso
    useGetUserList.ts     buscar (com loading e erro), teste ao lado
    useCreateUser.ts      criar
    useUpdateUser.ts      editar
    useSelectUser.ts      ler do cache, sem loading
```

Cada arquivo tem um papel:

- **`endpoints.ts`** guarda só os caminhos (`usersEndpoints.list`, `usersEndpoints.detail(id)`). Hooks e mocks importam os mesmos, então um caminho mudado não deixa os dois fora de sincronia.
- **`keys.ts`** é a fábrica de chaves: semânticas e hierárquicas, nunca uma URL (os motivos estão em [uma convenção para hooks de API](/pt/blog/api-hooks-convention/)).
- **`types.ts`** não define tipos à mão: dá nomes curtos aos tipos gerados do schema OpenAPI do serviço (`type User = components["schemas"]["User"]`). Quando o backend muda um campo, o TypeScript aponta todos os lugares afetados.
- **`index.ts`** exporta só hooks e tipos. O resto (como a URL é montada, o loader, os helpers) fica dentro da pasta e pode mudar sem quebrar quem usa.
- **Um arquivo por hook**, com o teste ao lado. O nome diz a ação, de uma lista fechada de verbos: `useGet*`, `useCreate*`, `useUpdate*`, `useDelete*`.

## Tipos gerados, não escritos

O [openapi-typescript](https://openapi-ts.dev/) lê o `openapi.yaml` do serviço e gera um arquivo de tipos. Rodo a geração sempre que mexo nos hooks daquele serviço:

```json
"scripts": {
  "schema:users": "openapi-typescript ./schemas/users.yaml --output ./src/__generated__/users.ts"
}
```

```ts
import type { components } from "../../__generated__/users"

export type User = components["schemas"]["User"]
export type UserPage = components["schemas"]["UserPage"]
```

O ganho não é só autocomplete: o contrato passa a ser verificado. Um campo renomeado no backend vira erro de compilação, e não um `undefined` em produção.

## Buscar e ler são hooks diferentes

Os hooks `useGet*` devolvem tudo o que o `useQuery` devolve: dados, loading, erro. São para a tela que é dona daquele dado.

Os hooks `useSelect*` são para quem só precisa ler: um nome numa célula, um contador no cabeçalho. Eles procuram primeiro no cache (inclusive em listas já carregadas), buscam em segundo plano se precisar, e podem usar [batch loading](/pt/blog/batch-loading/) para juntar pedidos. Quem usa não lida com loading nem erro.

## O que isso resolve

- Uma busca tem um lugar só, então a chave de cache é a mesma em todas as telas, e invalidar depois de uma mutação atualiza todas.
- Mudanças no backend aparecem na compilação.
- Quem chega no projeto acha as chamadas pelo nome do serviço e do método, sem procurar por `fetch(`.

Há código repetido entre os hooks (montar parâmetros, chamar `fetch`, tipar a resposta), e essa é a próxima etapa: abstrair o padrão num helper ou gerar os hooks direto do schema, com ferramentas como o [Orval](https://orval.dev/). Mas a estrutura vem primeiro: sem ela, não há padrão para abstrair.
