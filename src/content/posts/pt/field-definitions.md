---
title: "Telas de detalhe como dados: FieldDefinition"
description: "Por que descrevo os campos de uma tela de detalhes numa lista tipada, em vez de escrever um JSX por campo, e como os caminhos conferidos pelo TypeScript, as regras de vazio e a tradução cabem nisso."
date: 2026-03-11
tags: [TypeScript, React, Arquitetura]
---

Toda aplicação tem telas de detalhe: o perfil de um usuário, um pedido, uma conta. São listas de rótulo e valor, e o jeito óbvio de escrever é um bloco de JSX por campo:

```tsx
<dl>
  <dt>{t("fields.name")}</dt>
  <dd>{user.profile.name}</dd>

  {user.profile.phone ? (
    <>
      <dt>{t("fields.phone")}</dt>
      <dd>{user.profile.phone}</dd>
    </>
  ) : null}

  {user.status !== "invited" && user.createdAt ? (
    <>
      <dt>{t("fields.memberSince")}</dt>
      <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
    </>
  ) : null}
  {/* …mais vinte */}
</dl>
```

Funciona com cinco campos. Com trinta, espalhados em abas, num drawer e num modal de resumo, aparecem os problemas de sempre: cada campo decide do seu jeito o que é vazio (`0` some porque alguém escreveu `value &&`), o mesmo campo é formatado de um jeito diferente em cada tela, e renomear `phone` na API só quebra quando alguém abre a tela.

## Descrever em vez de escrever

A decisão foi tratar a tela como dados. Cada campo é um objeto que diz **onde está o valor**, **como se chama**, **quando aparece** e **como se formata**:

```ts
const USER_FIELDS: FieldDefinition<User>[] = [
  { label: "fields.name", value: "profile.name" },
  { label: "fields.phone", value: "profile.phone", defaultValue: "—" },
  {
    label: "fields.status",
    value: "status",
    transform: (status, { t }) => <StatusBadge status={status}>{t(`status.${status}`)}</StatusBadge>,
  },
  {
    label: "fields.memberSince",
    value: "createdAt",
    visible: (_, user) => user.status !== "invited",
    transform: (date) => new Date(date).toLocaleDateString(),
  },
]
```

E a tela só percorre o resultado:

```tsx
const resolve = useFieldResolver({ fields: USER_FIELDS, namespace: "users" })

return (
  <dl>
    {resolve(user).map((row) => (
      <div key={row.key}>
        <dt>{row.label}</dt>
        <dd>{row.value}</dd>
      </div>
    ))}
  </dl>
)
```

<details class="compare">
<summary>useFieldResolver</summary>

```tsx
const { t } = useTranslation("users")

return (
  <dl>
    {user.profile.name ? (
      <div>
        <dt>{t("fields.name")}</dt>
        <dd>{user.profile.name}</dd>
      </div>
    ) : null}
    <div>
      <dt>{t("fields.phone")}</dt>
      <dd>{user.profile.phone ?? "—"}</dd>
    </div>
    <div>
      <dt>{t("fields.status")}</dt>
      <dd>
        <StatusBadge status={user.status}>
          {t(`status.${user.status}`)}
        </StatusBadge>
      </dd>
    </div>
    {user.status !== "invited" && user.createdAt ? (
      <div>
        <dt>{t("fields.memberSince")}</dt>
        <dd>{new Date(user.createdAt).toLocaleDateString()}</dd>
      </div>
    ) : null}
  </dl>
)
```

</details>

Desligue o switch para ver a mesma tela escrita à mão: cada linha repete o markup, a tradução e a checagem de vazio, e a lógica se espalha em ternários pelo JSX. Com o resolver ela fica unificada num lugar só, e a view não tem nenhum `if`.

O código completo, com testes, está no snippet [FieldDefinition e useFieldResolver](/pt/snippets/#field-definition).

## Por que cada peça existe

**Caminhos tipados.** `value` não é uma string qualquer: é `Path<User>`, a união de todos os caminhos possíveis (`"profile" | "profile.name" | "profile.phone" | …`). Se a API renomear `phone`, o tipo gerado muda e a lista de campos deixa de compilar. O `transform` também recebe o tipo certo: em `value: "status"`, o parâmetro é `"active" | "invited" | "disabled"`, não `unknown`.

**Uma regra de vazio para tudo.** `undefined` sempre some, porque é um campo que não veio. `null` e `""` somem por padrão, e a opção `exclude` muda isso para a tela inteira (por exemplo, esconder também `false`). `0` e `false` ficam por padrão, porque costumam ser dados de verdade. Quem precisa mostrar algo no vazio declara um `defaultValue`, que tira aquele campo da regra. Ninguém mais escreve `value &&`.

**`visible` recebe o valor cru e o item.** A regra de exibição olha o dado antes do `defaultValue`, e pode depender de outro campo ("mostra a data de entrada só se não for um convite") sem que o JSX vire uma árvore de condicionais.

**Rótulos são chaves de tradução.** `label` é uma chave, traduzida pelo resolver. Quando o rótulo depende do item, é uma função que recebe `{ item, t }` e pode devolver um nó (um rótulo com tooltip, por exemplo).

**O resolver é puro.** `createFieldResolver(fields, { t, exclude })` não usa React: recebe a lista e devolve uma função `item => linhas`. Dá para testar com objetos simples, sem renderizar nada, e usar fora de componentes (numa exportação CSV, por exemplo).

**O hook só junta tradução e memória.** `useFieldResolver` pega o `t` do namespace e memoriza o resolver pela referência de `fields`. Por isso a lista fica fora do componente: um array escrito inline seria novo a cada render e recriaria o resolver. O `t` é lido por uma ref, então trocar de idioma traduz os rótulos sem montar outra lista.

## O que se ganha

- **A view fica legível.** As regras de vazio, visibilidade e formatação moram no resolver, num lugar só; a tela vira um `map` sem `if`/`else` nem ternário por campo, e lê-se de cima a baixo.
- **Uma tela nova é uma lista nova.** O layout já existe; o trabalho é decidir os campos.
- **A mesma lista serve a vários lugares.** O drawer de resumo usa `USER_FIELDS.slice(0, 4)`, a página completa usa tudo, e os dois formatam igual.
- **Revisão fica fácil.** Um diff de campos é uma linha por campo, não um bloco de JSX.
- **O compilador acha os campos quebrados**, não o usuário.

## Quando não usar

Telas com layout muito específico, como um cabeçalho com avatar ou um gráfico no meio, não precisam forçar tudo numa lista. Uso as definições para a parte que é rótulo e valor e escrevo o resto à mão. A regra é a mesma de qualquer abstração: ela deve tirar repetição real, não esconder uma tela que só aparece uma vez.
