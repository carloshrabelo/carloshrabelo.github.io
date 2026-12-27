# Sugestões para o site e o CV

Lista do que ainda pode ser adicionado ou mudado, por prioridade. Os itens marcados
com **(você)** dependem de informações que só você tem.

## 1. Conteúdo do CV (maior impacto)

- **Tópicos com resultado (você).** Trocar descrições de tarefa por
  "verbo + o que foi feito + efeito ou escala". Hoje os mais fracos são:
  - Wunderman Thompson: "Maintenance and evolution of legacy systems." Para quais
    clientes ou marcas? O que melhorou?
  - Farfetch: "Maintenance and evolution of the back office…" Quantas lojas ou
    devices? Alguma funcionalidade marcante?
  - Gamifica e Juntos Somos Mais: algum número (performance, cobertura de testes,
    times atendidos pelo design system)?
- **Números sempre que possível (você).** Usuários, lojas, times, tempo de build,
  ganho de performance, componentes no design system.
- **Revisar os textos da ComplyAdvantage e do Mesh (você).** Foram escritos a partir
  dos repositórios; confirme o que pode ser dito publicamente.
- **Cidade e modelo de trabalho nas outras experiências (você).** Hoje só a
  ComplyAdvantage tem "Lisbon (Hybrid)".
- **Autorização de trabalho na UE (você).** Para recrutadores em Portugal e na
  Europa, uma linha no cabeçalho ou na página de recrutadores ajuda muito.
- **Certificações ou cursos recentes (você).** A formação para em 2013; cursos
  recentes (acessibilidade, arquitetura front-end, cloud) mostram atualização.
- **Grafia em português.** Revisar o texto em pt depois que o inglês estiver
  fechado, já que agora o inglês é o principal.

## 2. Novas páginas

| Página                      | O que mostra                                                                                                   | Esforço         |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- | --------------- |
| **Sobre**                   | História, como você trabalha, a mudança para Lisboa, o zouk                                                    | Baixo           |
| **Estudos de caso**         | Um projeto em profundidade: problema, decisões, resultado (Lisbon Dance, PuniUI, esta migração Gatsby → Astro) | Médio           |
| **Blog / artigos**          | Design systems, testes visuais, migrações. Ajuda no Google e mostra como você pensa                            | Médio, contínuo |
| **TIL / notas**             | Notas curtas do dia a dia; mais fácil de manter que um blog                                                    | Baixo, contínuo |
| **Now**                     | O que você está fazendo ou aprendendo agora                                                                    | Baixo           |
| **Uses**                    | Setup, editor, ferramentas                                                                                     | Baixo           |
| **Para recrutadores**       | Disponibilidade, modelo de trabalho, autorização na UE, CV em PDF                                              | Baixo           |
| **Palestras / open source** | Talks, meetups, PRs relevantes                                                                                 | Baixo           |

Com Astro, blog, TIL e estudos de caso ficam como coleções em Markdown/MDX, no
mesmo padrão das coleções que o site já tem.

## 3. Projetos pessoais

- **Mais projetos.** Mesmo pequenos: ferramentas, experimentos, libs.
- **Seu papel e decisões.** Por que cada tecnologia, o que foi difícil, o que você
  faria diferente.
- **Métricas.** Lighthouse, usuários ou acessos do Lisbon Dance, downloads ou
  estrelas do PuniUI.
- **Este site como projeto.** A migração Gatsby → Astro, o PDF gerado no build,
  os testes visuais e de acessibilidade, o Lighthouse 100.

## 4. Visual e experiência

- [x] **Modo escuro.** Segue o sistema, com botão na barra do topo; a escolha fica
      salva no dispositivo.
- [x] **Open Graph por página.** Imagem 1200×630 por página e idioma, gerada no
      build (`integrations/og-images.mjs`).
- [x] **Contraste.** Textos usam `--color-primary-text` (`#067a93` no claro,
      `#3fd0ef` no escuro); o `#0abde3` fica em ícones, badges e barras.
- [x] **Duração dos empregos.** "1 yr 8 mos" ao lado das datas.
- [x] **Transição entre páginas.** View Transitions em CSS, desligada com
      movimento reduzido.

## 5. Técnico

- [x] **HTTPS obrigatório no GitHub Pages.** Ativado.
- [x] **Testes visuais na CI.** Job `visual` na imagem oficial do Playwright, com
      snapshots Linux (`npm run test:visual:linux`).
- [ ] **Analytics sem cookies (você).** Plausible, Umami, GoatCounter ou
      Cloudflare Web Analytics; precisa criar a conta e me passar o código do site.
- [ ] **Formulário de contato (você).** Formspree ou similar, ou um link do
      Cal.com; precisa de conta.
- [ ] **RSS.** Só faz sentido quando houver blog ou TIL.
- [ ] **Domínio de e-mail.** Você preferiu manter o hotmail; fica registrado como
      opção (`contato@carloshrabelo.dev` com encaminhamento grátis no Cloudflare).

## 6. Divulgação

- Atualizar o LinkedIn com os mesmos textos do CV em inglês.
- Link do site no perfil do GitHub e no README do perfil.
- Pinned repos no GitHub: Lisbon Dance, PuniUI e este site.
