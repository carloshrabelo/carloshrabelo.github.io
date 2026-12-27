# Como editar o conteúdo

Todo o texto do currículo fica em `src/content/` (YAML) e `src/data/` (TypeScript).
Os campos traduzíveis têm `pt` (obrigatório) e `en` (opcional — sem ele, a versão
em inglês mostra o texto em português).

## Nova experiência profissional

Crie `src/content/experience/AAAA-MM-empresa.yaml`:

```yaml
company: "Empresa"
role:
  pt: "Engenheiro Front-End"
  en: "Front-End Engineer"
start: "2024-01" # AAAA-MM
# end: "2025-06"  # omita para "atual"
description:
  pt:
    - "Texto com [link opcional](https://exemplo.com)."
  en:
    - "Text with an [optional link](https://example.com)."
technologies:
  - "TypeScript"
  - "React"
```

As experiências são ordenadas pela data de início (mais recente primeiro).

## Projetos pessoais

`src/content/personal-projects/*.yaml` — aparecem na página "Projetos"
(`/projects/` e `/pt/projetos/`). Campos: `title`, `about`, `url` (site), `repository`,
`technologies`, `image` (caminho relativo ao YAML, ex.
`"../../assets/projects/nome.png"`) e `imageAlt`.

## Formação e projetos

`src/content/education/*.yaml` e `src/content/projects/*.yaml` — a ordem de
exibição vem do campo `order`.

## Perfil, contatos, idiomas e conhecimentos

- `src/data/profile.ts` — nome, telefone, e-mail, redes sociais, idiomas falados
- `src/data/skills.ts` — badges de "Conhecimentos"
- `src/i18n/ui.ts` — textos fixos da interface (títulos das seções, descrição da barra lateral…)

## Antes de abrir um PR

```sh
npm run lint && npm run check && npm test && npm run test:e2e
```

Se a mudança altera o visual de propósito, regrave os snapshots com
`npm run test:e2e:update` e confira as imagens em `tests/e2e/__screenshots__/`.
