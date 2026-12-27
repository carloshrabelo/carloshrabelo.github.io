# Guia de desenvolvimento

O site é em Astro (saída estática), com o inglês como idioma padrão: `/` e
`/projects/` em inglês, `/pt/` e `/pt/projetos/` em português. O CV em PDF, as
imagens de compartilhamento e o sitemap são gerados no build.

## Rodar localmente

```sh
npm install
npx playwright install chromium   # usado pelo PDF, imagens OG e testes
npm run dev                       # http://localhost:4321
```

O PDF também é gerado em `npm run dev`, a partir do código do servidor em
execução. Depois de mudar `integrations/` ou `astro.config.mjs`, reinicie o
`npm run dev`.

## Conteúdo

Todo o texto do currículo fica em `src/content/` (YAML) e `src/data/`
(TypeScript). Os campos traduzíveis têm `pt` (obrigatório) e `en` (opcional:
sem ele, a versão em inglês mostra o texto em português).

### Nova experiência profissional

Crie `src/content/experience/AAAA-MM-empresa.yaml`:

```yaml
company: "Empresa"
# client: "Cliente"   # para consultorias: o CV mostra "Cliente via Empresa"
role:
  pt: "Engenheiro Front-End"
  en: "Front-End Engineer"
location:
  pt: "Lisboa (Híbrido)"
  en: "Lisbon (Hybrid)"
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

As experiências são ordenadas pela data de início (mais recente primeiro). As
iniciadas antes de 2018 (`DETAILED_SINCE` em `src/components/ResumePage.astro`)
aparecem resumidas em "Experiência anterior". A duração ("2 anos e 9 meses") é
calculada no build; nos testes, `CV_NOW=2026-12-01` fixa a data.

### Projetos, formação e projetos pessoais

- `src/content/projects/*.yaml`: projetos profissionais, na coluna lateral do CV.
- `src/content/education/*.yaml`: formação.
- `src/content/personal-projects/*.yaml`: página "Projetos" (`/projects/` e
  `/pt/projetos/`). Campos: `title`, `about`, `url`, `repository`,
  `technologies`, `image` (caminho relativo ao YAML, ex.
  `"../../assets/projects/nome.png"`) e `imageAlt`.

A ordem de exibição vem do campo `order`.

### Perfil, competências e textos fixos

- `src/data/profile.ts`: nome, e-mail, redes sociais, idiomas falados e os dados
  usados pelo SEO (cidade, país e empresa atual).
- `src/data/skills.ts`: grupos de "Competências" (texto corrido no CV e
  `knowsAbout` nos dados estruturados).
- `src/i18n/ui.ts`: textos da interface, incluindo o título e a descrição das
  páginas nos buscadores (`seo.home.title` e `site.description`).
- Telefone: só no PDF, configurado em `cvPdf({ phone })` no `astro.config.mjs`.
  O HTML do site nunca contém o número (há um teste para isso).

### Nova página

Adicione a rota nos dois idiomas em `src/i18n/routes.ts`. Daí saem o
`canonical`, os `hreflang`, o seletor de idioma, a imagem de compartilhamento
(`/og/<página>-<idioma>.png`) e as versões alternativas no sitemap.

## SEO

O foco é "Front-End em Lisboa" e "trabalho remoto a partir de Portugal".

- `src/layouts/BaseLayout.astro`: título, descrição, Open Graph/Twitter,
  `canonical`, `hreflang` e os dados estruturados (`ProfilePage` + `Person`,
  com `sameAs` para GitHub e LinkedIn).
- Sitemap: `/sitemap-index.xml` (`@astrojs/sitemap`) e o mesmo índice em
  `/sitemap.xml` (`src/pages/sitemap.xml.ts`).
- Imagens de compartilhamento: `integrations/og-images.mjs` fotografa as
  páginas `src/pages/og-card/[slug].astro` no build.

## Ícones

Os favicons e ícones do app em `public/` saem de `src/assets/icon.png`
(512×512). Depois de trocar essa imagem, rode `npm run icons`.

## Verificações

Rode todas antes de levar uma mudança para a `main`:

```sh
npm run format:check   # oxfmt (npm run format corrige)
npm run lint           # oxlint
npm run check          # astro sync + tsc (TypeScript 7, inclui os .astro)
npm test               # Vitest
npm run test:e2e       # Playwright: funcional, acessibilidade e visual (macOS)
npm run test:visual:linux   # snapshots visuais de Linux, via Docker, como na CI
```

Se a mudança altera o visual de propósito, regrave os snapshots com
`npm run test:e2e:update` e `npm run test:visual:linux -- --update-snapshots`,
confira as imagens em `tests/e2e/__screenshots__/` e atualize as screenshots
do README com `npm run build && npm run screenshots`.

## Commits

As mensagens seguem o [Conventional Commits](https://www.conventionalcommits.org/), conferidas
pelo commitlint no hook `commit-msg` (instalado pelo `npm install`). O assunto é em português e
começa com letra minúscula: `feat(cv): adiciona …`, `fix(seo): …`, `docs: …`.

## Publicação

O trabalho é feito numa branch e levado para a `main` com merge local
(`git merge --ff-only`) e push. Cada push na `main` publica o site no GitHub
Pages pelo workflow `deploy.yml`; o `ci.yml` roda as verificações nas outras
branches.
