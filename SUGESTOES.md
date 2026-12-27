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

- **Modo escuro.** Respeitando a preferência do sistema, com botão para alternar.
- **Foto e Open Graph.** Gerar uma imagem de compartilhamento por página (nome,
  cargo, título da página) para LinkedIn e Slack.
- **Contraste.** O `#0abde3` sobre fundo claro fica abaixo do WCAG AA em textos
  pequenos (o teste de contraste está desligado por isso). Uma opção é usar um tom
  mais escuro só em texto e manter o `#0abde3` em ícones e barras.
- **Datas relativas.** "1 yr 8 mos" ao lado das datas, como no LinkedIn.
- **Animação.** Uma única transição entre páginas (View Transitions do Astro).

## 5. Técnico

- **HTTPS obrigatório no GitHub Pages.** Hoje `https_enforced` está desligado;
  é só ativar em Settings → Pages → Enforce HTTPS.
- **Analytics sem cookies.** Plausible, Umami ou Cloudflare Web Analytics, para
  saber quantas pessoas veem o CV e baixam o PDF (precisa de conta).
- **Formulário de contato.** Formspree ou similar, ou um link do Cal.com.
- **RSS.** Se o blog ou o TIL entrarem.
- **Testes visuais na CI.** Hoje os snapshots são gerados no macOS e a CI pula os
  testes visuais; dá para gerar snapshots Linux num container do Playwright.
- **Domínio de e-mail.** Você preferiu manter o hotmail; fica registrado como
  opção (`contato@carloshrabelo.dev` com encaminhamento grátis no Cloudflare).

## 6. Divulgação

- Atualizar o LinkedIn com os mesmos textos do CV em inglês.
- Link do site no perfil do GitHub e no README do perfil.
- Pinned repos no GitHub: Lisbon Dance, PuniUI e este site.
