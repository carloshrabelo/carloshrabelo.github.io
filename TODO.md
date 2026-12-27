# TODO — Modernização do carloshrabelo.dev

Plano para migrar o site (currículo pessoal) de Gatsby 2 para uma stack atual,
**mantendo a UI final idêntica** (layout, cores, tipografia, responsivo e impressão).

---

## Status (2026-12-27)

Migração executada no branch `migration/astro` (ainda não publicada).

**Feito:** Astro 7 + TypeScript, conteúdo em YAML validado por schema, i18n por rota
(`/` e `/en/`) com HTML pré-renderizado, CSS puro com especificidade idêntica à
original, ícones SVG extraídos do build antigo, SEO (canonical, hreflang, Open
Graph, JSON-LD, sitemap, robots), 404 estática, kill switch do service worker
antigo, Vitest + Playwright (funcional, i18n, axe e regressão visual), oxlint,
Prettier (depois oxfmt), `astro check` (depois `tsc` do TypeScript 7), CI, deploy via GitHub Actions, Dependabot, README e
CONTRIBUTING. `npm audit`: 0 vulnerabilidades.

**Paridade visual** (comparação pixel a pixel com o site publicado): pt-BR ≤0,06%
em desktop, tablet, mobile e impressão A4 (diferenças só no reescalonamento do
avatar e das bandeiras). Em inglês o texto muda de propósito — ver abaixo.

**Mudanças de comportamento intencionais:**

- Em inglês, as descrições das experiências agora aparecem traduzidas. No site
  antigo elas ficavam em português por um bug de hidratação do React
  (`dangerouslySetInnerHTML` não é atualizado ao hidratar).
- O idioma vem da URL; a detecção pelo navegador continua (visitantes com
  navegador em inglês vão para `/en/`), mas a escolha manual é lembrada.
- O item "Sobre" (`/cv`, oculto e inexistente) foi removido do menu.

**Pendências / decisões suas:**

- [ ] Publicar: trocar Settings → Pages → Source para "GitHub Actions" **antes**
      de enviar este código para `master` (hoje `master` guarda o build e é servido
      direto; código-fonte lá sem a troca derruba o site).
- [ ] Contraste de cores abaixo do WCAG AA (`#0abde3` em textos/badges, menu
      `#c8d6e5` sobre `#576574`). Mantido para preservar a UI; a regra
      `color-contrast` está desligada no teste de acessibilidade.
- [ ] Skype (descontinuado em 2025) e Facebook na barra lateral: manter ou remover?
- [ ] Conteúdo desatualizado (última experiência de 2022), telefone público.
- [ ] Opcional: PDF do CV gerado no build; medir Lighthouse após publicar.
- [ ] Snapshots visuais gravados no macOS; a CI (Linux) roda só os testes
      funcionais. Se quiser regressão visual na CI, gravar snapshots Linux via Docker.

---

## Convenções de trabalho

- Commits, branches e PRs **sem qualquer identificação de IA/Claude**: sem `Co-Authored-By`, sem rodapé "Generated with…", sem prefixo `claude/` em branches. Autor dos commits = configuração git local do dono do repositório.

---

## 0. Diagnóstico do estado atual

**Stack:** Gatsby 2.22 · React 17 · styled-components 5 · i18next 19 / react-i18next 11 ·
gatsby-image (descontinuado) · gatsby-plugin-offline · react-visibility-sensor ·
deploy via `gh-pages` para o branch `master` · domínio `carloshrabelo.dev` (`static/CNAME`).

**O site é, na prática, uma única página estática** (`/`) com:

- Sidebar fixa (vCard: avatar hexagonal, descrição, redes sociais, contatos)
- Barra superior com seletor de idioma (EN / PT-BR) e logo no mobile
- Nav lateral (desktop) / barra inferior (mobile) com 1 item ("Currículo")
- Conteúdo em 2 colunas: Experiência | Formação, Idiomas (barras de progresso), Projetos, Conhecimentos (badges)
- Estilos de impressão dedicados (o site funciona como CV em PDF)

**Problemas encontrados:**

- [x] Gatsby 2 / Node antigo — não compila em Node atual; dependências com vulnerabilidades e EOL.
- [x] Dois lockfiles (`package-lock.json` **e** `yarn.lock`).
- [x] `package.json` e `README.md` ainda são do starter (`gatsby-starter-default-i18next`, autora/repo errados).
- [x] i18n só no cliente: idioma detectado via `navigator` → HTML gerado sempre em PT-BR, conteúdo "pisca" e SEO/`lang` errados (`SEO` fixa `lang="en"`).
- [x] `loadData` faz merge **por índice** entre `experience.json` e `experience.en.json` — frágil (inserir um item desalinha as traduções) e chama `require` dinâmico dentro de hook.
- [x] `withTrans` cria um `I18nextProvider` por componente envolvido (Layout, Vcard, Header…).
- [x] Código morto: `_layout.js`, `header.js`, `image.js`, `layout.css` (só usado pelo `_layout`), `useTheme.js`, `Badge`/`technologies` comentados, `certificates*.json`, `gatsby-astronaut.png`, `tw.png`, `gatsby-browser/ssr/node.js` vazios, imports não usados (`FaFlag`, `FaMapMarkedAlt`, `ageDate`…).
- [x] `import Flex from "../components/flex"` vs arquivo `Flex.js` — funciona só em FS case-insensitive (macOS); quebra no Linux/CI.
- [x] `console.info` em produção (`loadData`, `useTheme`, `image.js`).
- [x] `dangerouslySetInnerHTML` nas descrições de experiência.
- [x] Hack em `layout.css` que depende de classes geradas pelo styled-components (`.MyBlock__Block-gHqVcE.bCLUje`) — não funciona de forma confiável.
- [x] Nav aponta para `/cv` (rota inexistente, item escondido com `display:none`); `404` faz redirect por JS.
- [ ] Links sociais hardcoded no `Vcard` (Facebook, Skype…) em vez de virem de `contacts.json`; Skype foi descontinuado. _(movidos para `src/data/profile.ts`; Skype mantido para não mudar a UI — decidir se sai)_
- [x] Bandeiras como PNG + gatsby-image para um ícone de 16px.
- [ ] Acessibilidade: `<a>` sem `href` como botão de idioma, links-ícone sem `aria-label`, vários `<h1>` por página, `Avatar` com `alt` num `<svg>`. _(corrigido, exceto contraste — ver "Pendências")_
- [x] Sem lint, sem testes, sem CI, sem TypeScript.
- [ ] Dados desatualizados (experiência termina em 2022, data do último commit: set/2023).

---

## 1. Decisão de stack (recomendação)

**Recomendado: [Astro](https://astro.build) + TypeScript + CSS (custom properties / CSS Modules)**

Por quê:

- O site é conteúdo estático → Astro gera HTML puro com **zero JS** por padrão; só as "ilhas" interativas (seletor de idioma, barras de progresso animadas) enviam JS.
- **Content Collections** com schema Zod → dados do CV tipados e validados no build.
- **i18n nativo com rotas** (`/` e `/en/`) → HTML pré-renderizado em cada idioma, SEO correto, sem flash.
- Otimização de imagens nativa (`astro:assets`) substitui gatsby-image/sharp.
- Deploy simples no GitHub Pages via Action oficial.

Alternativas consideradas:

| Opção                           | Prós                                             | Contras                                                                       |
| ------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| Astro (recomendado)             | Zero JS, i18n/rotas nativos, content collections | Reescrever componentes em `.astro` (são simples)                              |
| Next.js 15 (`output: 'export'`) | Reaproveita JSX quase 1:1                        | Runtime React inteiro para uma página estática; i18n estático mais trabalhoso |
| Vite + React 19 (SPA)           | Migração mais rápida                             | Mantém o problema de SEO/i18n client-side                                     |
| Upgrade Gatsby 5                | Menor mudança                                    | Ecossistema em declínio; muitas quebras de plugin no caminho 2→5              |

> Se quiser manter React nos componentes, Astro aceita `.tsx` (integração `@astrojs/react`) — dá para migrar os componentes quase como estão e só depois convertê-los para `.astro`.

**Estilos:** trocar styled-components por **CSS puro com custom properties** (já existem em `theme/variables.js`) + CSS Modules ou `<style>` escopado do Astro. Usar media queries nativas no lugar de `styled-media-query` (breakpoints: small 450px, medium 768px, large 1170px — conferir os valores exatos da lib).

---

## 2. Fase 0 — Congelar a UI atual (rede de segurança)

Antes de mudar qualquer coisa, capturar a "verdade" visual.

- [x] Fazer o build atual rodar uma última vez (Node 14 via `nvm`/`volta` ou container) **ou** usar o site em produção. _(usado o build publicado em `origin/master`)_
- [x] Tirar screenshots de referência com Playwright:
  - [x] Desktop (1440px) e mobile (375px)
  - [x] PT-BR e EN
  - [x] Modo impressão (`page.emulateMedia({ media: 'print' })`) + `page.pdf()` para comparar o CV em PDF
- [x] Guardar em `tests/visual/__baseline__/` e escrever teste de regressão visual (`toHaveScreenshot` com tolerância pequena).
- [x] Anotar fontes, cores e espaçamentos computados (DevTools) de elementos-chave: sidebar, títulos de seção, badges, barras de progresso, datas.

---

## 3. Fase 1 — Fundação do novo projeto

- [x] Criar branch `migration/astro`.
- [x] `npm create astro@latest` (template vazio, TypeScript strict).
- [x] Definir Node LTS em `.nvmrc` / `engines` e um único gerenciador de pacotes (pnpm ou npm) — remover o lockfile extra.
- [x] Configurar ESLint (flat config) + Prettier (manter `.prettierrc` atual) + `prettier-plugin-astro`. (depois migrado para oxlint)
- [x] Configurar `site: 'https://carloshrabelo.dev'` e mover `CNAME` para `public/`.
- [x] Estrutura proposta:
  ```
  src/
    content/
      config.ts            # schemas Zod
      experience/          # 1 arquivo por experiência (ver Fase 2)
      education/
      projects/
    data/
      profile.ts           # nome, contatos, redes sociais, idiomas
      skills.ts            # conhecimentos
    i18n/
      ui.ts                # strings de interface (ex-locales/*.json)
      utils.ts             # getLangFromUrl, useTranslations, formatPeriod
    components/
      Sidebar/ (Vcard, SocialLinks, ContactList)
      TopBar.astro, LanguageSwitcher.astro, Nav.astro
      Section.astro, ExperienceItem.astro, Period.astro
      Badge.astro, LanguageLevel.astro, Avatar.astro
    layouts/BaseLayout.astro  # <html lang>, SEO, OG, fontes, tema
    pages/
      index.astro             # pt-BR
      en/index.astro          # en
      404.astro
    styles/
      tokens.css              # variáveis (ex-theme/variables.js)
      global.css              # ex-GlobalStyle
      print.css
  ```

---

## 4. Fase 2 — Modelo de dados e i18n

- [x] Substituir o merge por índice por **conteúdo localizado por item**. Opções:
  - (a) um arquivo por item com campos bilíngues:
    ```yaml
    # src/content/experience/alter-solutions.yaml
    company: Alter Solutions Portugal
    start: 2021-04
    end: 2022-10
    role: { pt: Engenheiro Front-End, en: Front-End Engineer }
    description:
      pt: ["Manutenção e evolução do Backoffice…"]
      en: ["Maintenance and evolution of…"]
    technologies: [CSS Modules, TypeScript, React, Next.js, …]
    ```
  - (b) pastas `experience/pt/*.md` e `experience/en/*.md` com o mesmo slug.
  - **Recomendado (a)** — dados não-traduzíveis (empresa, datas, tecnologias) ficam num só lugar.
- [x] Schemas Zod com datas como `YYYY-MM` (hoje são strings `MM-DD-YYYY` interpretadas pelo `new Date`, sujeito a fuso/locale).
- [x] Remover campos mortos (`description2`, `about`) ou decidir se entram na UI.
- [x] Descrições em Markdown inline (negrito/links) em vez de HTML cru + `dangerouslySetInnerHTML`.
- [x] Mover `locales/*/translations.json` para `src/i18n/ui.ts` tipado (chaves verificadas pelo TS).
- [x] i18n por rota: `/` = PT-BR (default), `/en/` = EN. `astro.config` → `i18n: { defaultLocale: 'pt-br', locales: ['pt-br','en'] }`.
- [x] Seletor de idioma vira **links** (`<a href="/en/" hreflang="en">`), sem JS.
- [x] Opcional: redirect leve na primeira visita com base em `navigator.language` (guardar escolha em `localStorage`) para manter o comportamento atual de auto-detecção.
- [x] `formatPeriod` com `Intl.DateTimeFormat` executado no build (mesma saída de hoje: "janeiro 2022 - presente" / só ano no `dateShort`).
- [ ] Mover contatos e redes sociais para `profile.ts` (fonte única para sidebar e header de impressão). Revisar: remover Skype? manter Facebook?

---

## 5. Fase 3 — Recriar os componentes (paridade visual)

Converter 1:1 e validar contra os screenshots a cada componente.

- [x] `tokens.css` ← `theme/variables.js` + `theme/index.js` (unificar; hoje há duplicação, ex.: `colors.primary` aponta para a var CSS).
- [x] `global.css` ← `GlobalStyle.js` (remover seletor `#___gatsby`; aplicar o flex do layout num wrapper próprio).
- [x] Fonte Nunito (400/600) via `@fontsource/nunito` self-hosted (sem Google Fonts em runtime) — **atenção:** o tema declara "Nunito Sans" mas carrega "Nunito"; conferir qual é de fato renderizado e manter. _(verificado: Nunito era baixada mas nunca usada — a pilha começa em "Nunito Sans". Mantida a pilha original e removido o download; visual idêntico)_
- [x] `Avatar` (SVG hexagonal com clipPath) — usar `id` estável em vez de `uuid` a cada render; imagem otimizada via `astro:assets`.
- [x] `Sidebar/Vcard` + `Widget` + `ContactWidget` (remover duplicação de `Title`/`Box` entre `Widget.js` e `styled.js`).
- [x] `TopBar` + `LanguageSwitcher` (bandeiras como SVG inline ou emoji, em vez de PNG + gatsby-image).
- [x] `Nav` (desktop lateral / mobile inferior) — remover item `/cv` inexistente ou criar a página.
- [x] `Section`, `ExperienceItem` (ex-`MyBlock`), `Period` + `FloatIcon`, `Badge`.
- [x] `LanguageLevel` (ex-`Progress`): animação ao entrar na viewport com `IntersectionObserver` (~10 linhas de JS) ou CSS scroll-driven animations; remove `react-visibility-sensor`.
- [x] Ícones: `astro-icon` ou `@iconify` com os mesmos ícones Font Awesome / Feather / Ionicons (só os SVGs usados entram no bundle).
- [x] `print.css`: portar todos os blocos `@media print` (`toPrint`, 9pt, colunas 55/45%, `print-color-adjust: exact`, ocultar nav/top bar). Considerar `@page { margin }`.
- [x] Reimplementar de forma correta o que o hack do `layout.css` tentava fazer (esconder bullets de algumas experiências antigas na impressão) — via flag no dado, ex.: `printCompact: true`. _(descartado: `layout.css` nunca era carregado, o hack não tinha efeito)_

---

## 6. Fase 4 — SEO, acessibilidade e performance

- [x] `BaseLayout`: `<html lang>` correto por rota, `<title>`, description, Open Graph/Twitter, `og:image` absoluto, `<link rel="alternate" hreflang>` e `canonical`.
- [x] Dados estruturados JSON-LD `Person` (nome, cargo, sameAs: GitHub/LinkedIn).
- [x] `@astrojs/sitemap` + `robots.txt`.
- [x] Manifest/ícones (substitui `gatsby-plugin-manifest`). **Remover** `gatsby-plugin-offline`/service worker — publicar um SW "kill switch" para desregistrar o SW antigo dos visitantes, senão eles ficam presos na versão em cache.
- [ ] A11y: botões/links com `aria-label`, um único `<h1>` (nome), hierarquia `h2`/`h3` nas seções, foco visível, contraste (`#959595` sobre `#222f3e` está abaixo de AA), `prefers-reduced-motion` na animação. _(feito, exceto contraste)_
- [x] Página 404 estática real (sem redirect por JS) com link para a home.
- [ ] Meta: Lighthouse ≥ 95 em todas as categorias; 0 KB de JS exceto ilhas.

---

## 7. Fase 5 — Qualidade e CI/CD

- [x] Testes:
  - [x] Regressão visual Playwright (baseline da Fase 0) — desktop, mobile, print, PT/EN.
  - [x] Teste unitário (Vitest) para `formatPeriod` e helpers de i18n.
  - [x] `astro check` (tipos) + validação de schemas no build.
  - [x] `@axe-core/playwright` para a11y.
- [x] GitHub Actions:
  - [x] `ci.yml`: lint → type-check → build → testes em PR.
  - [x] `deploy.yml`: `withastro/action` + `actions/deploy-pages` no push para o branch principal.
- [ ] Trocar o deploy `gh-pages -b master` por **GitHub Pages via Actions** (Settings → Pages → Source: GitHub Actions). Depois disso `master` pode virar o branch de código fonte e `develop` pode ser aposentado/fundido.
- [x] Renovate/Dependabot para manter dependências em dia.
- [ ] Opcional: gerar o **PDF do CV no build** (Playwright `page.pdf()`), publicando `/cv-carlos-rabelo-pt.pdf` e `/en/cv-carlos-rabelo-en.pdf` com link de download.

---

## 8. Fase 6 — Limpeza e documentação

- [x] Apagar tudo do Gatsby: `gatsby-*.js`, `.cache`, `public/` antigo, plugins, componentes mortos, imagens não usadas, `certificates*` (ou reativar a seção).
- [x] Reescrever `README.md` (o que é, como rodar, como editar o conteúdo, como publicar).
- [x] Corrigir `package.json` (nome, autor, repo, licença).
- [x] `CONTRIBUTING.md` curto explicando onde editar dados do CV.

---

## 9. Conteúdo (fora da migração técnica, mas recomendado)

- [ ] Atualizar experiência profissional (última entrada é de 2022).
- [ ] Revisar projetos, conhecimentos e nível de inglês (a chave `intermediate` exibe "Advanced" em EN — alinhar nome da chave e texto).
- [ ] Revisar se telefone pessoal deve continuar público.

---

## 10. Critérios de aceite

- [x] Diferença visual ≤ limiar definido vs. baseline em desktop, mobile e impressão, nos dois idiomas. _(pt-BR: ≤0,06% de pixels em desktop, tablet, mobile e impressão)_
- [x] HTML de `/` e `/en/` já vem traduzido sem JS.
- [x] Build roda em Node LTS atual, sem warnings de deprecação e `npm audit` limpo.
- [ ] Deploy automático em `carloshrabelo.dev` com HTTPS e domínio preservado.
- [ ] Nenhum visitante antigo fica preso no service worker do Gatsby. _(kill switch em `public/sw.js`; confirmar após o deploy)_

---

## Ordem sugerida / estimativa

| Fase                    | Esforço       |
| ----------------------- | ------------- |
| 0 — Baseline visual     | 0,5 dia       |
| 1 — Fundação            | 0,5 dia       |
| 2 — Dados + i18n        | 1 dia         |
| 3 — Componentes + print | 1,5–2 dias    |
| 4 — SEO/a11y/perf       | 0,5 dia       |
| 5 — Testes + CI/CD      | 0,5–1 dia     |
| 6 — Limpeza/docs        | 0,5 dia       |
| **Total**               | **~5–6 dias** |
