# carloshrabelo.dev

Site pessoal e currículo de Carlos Henrique Rabelo de Oliveira, publicado em
[carloshrabelo.dev](https://carloshrabelo.dev) (inglês, idioma padrão) e
[carloshrabelo.dev/pt/](https://carloshrabelo.dev/pt/) (pt-BR). As URLs antigas
(`/en/`, `/en/projects/`, `/projetos/`) redirecionam para as novas.

Feito com [Astro](https://astro.build) + TypeScript: HTML estático pré-renderizado
nos dois idiomas, CSS puro e só alguns bytes de JavaScript (seleção de idioma e
animação das barras de idiomas).

## Requisitos

- Node.js 22 (`nvm use`)
- npm

## Comandos

| Comando                   | O que faz                                                    |
| ------------------------- | ------------------------------------------------------------ |
| `npm install`             | Instala as dependências                                      |
| `npm run dev`             | Servidor local em `http://localhost:4321`                    |
| `npm run build`           | Gera o site estático e os PDFs do CV em `dist/`              |
| `npm run preview`         | Serve o `dist/` localmente                                   |
| `npm run check`           | Checagem de tipos (Astro + TypeScript + schemas do conteúdo) |
| `npm run lint`            | oxlint                                                       |
| `npm run format`          | Prettier                                                     |
| `npm test`                | Testes unitários (Vitest)                                    |
| `npm run test:e2e`        | Testes end-to-end, acessibilidade e regressão visual         |
| `npm run test:e2e:update` | Regrava os snapshots visuais após uma mudança intencional    |

Na primeira execução: `npx playwright install chromium` — o Chromium imprime o
CV em PDF (no build e também no `npm run dev`) e roda os testes e2e.

## Estrutura

```
src/
  content/            # dados do currículo (YAML, um arquivo por item)
    experience/       #   experiências profissionais
    education/        #   formação
    projects/         #   projetos profissionais
    personal-projects/#   projetos pessoais (com screenshot em src/assets/projects/)
  content.config.ts   # schemas (validação no build)
  data/               # perfil, contatos, redes sociais, idiomas, conhecimentos
  i18n/               # textos da interface e helpers de idioma/datas
  components/         # componentes .astro
  layouts/            # layout base (SEO, cabeçalho, barra lateral, navegação)
  pages/              # / e /pt/ (currículo), /projects/ e /pt/projetos/, 404
  styles/             # tokens e estilos globais
integrations/         # integração Astro que gera os PDFs do CV
public/               # arquivos servidos como estão (CNAME, ícones, og-image…)
tests/
  unit/               # Vitest
  e2e/                # Playwright (+ snapshots visuais em __screenshots__)
```

Para editar o conteúdo, veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Publicação

Cada push no branch `master` dispara `.github/workflows/deploy.yml`, que valida,
gera o site e publica no GitHub Pages. Pull requests e outros branches rodam
`.github/workflows/ci.yml`.

## Licença

MIT
