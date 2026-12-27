---
title: "PuniUI: a biblioteca de componentes que nasceu de um app"
description: "Como os componentes do lisbondance.com viraram a PuniUI, um tema e componentes no estilo do shadcn/ui, com documentação no Storybook, acessibilidade testada em cada história e docs legíveis por ferramentas de IA."
date: 2026-12-22
tags: [React, Design System, Acessibilidade, Projetos]
---

O [Lisbon Dance](/pt/blog/lisbon-dance/) tinha um visual próprio: botões com relevo que afundam ao toque, cantos bem arredondados, Nunito no texto e Fredoka nos títulos. Com o tempo, os componentes do app (botão, chips de estilo, calendário, gaveta, abas) passaram a ser copiados entre telas. Em vez de continuar copiando, separei tudo numa biblioteca: a [PuniUI](https://carloshrabelo.dev/puniui/).

O nome vem de _puni_ (ぷに), algo macio e elástico ao toque, que combina com uma interface amigável.

## No estilo do shadcn/ui

A PuniUI não é um pacote fechado: segue a ideia do shadcn/ui, em que os componentes são código que o projeto copia e pode mudar. O tema são tokens do shadcn/ui sobre o Tailwind CSS 4, então trocar cor, raio ou fonte é mudar variáveis, não reescrever componentes. O próprio app recebe os componentes por um script (`pnpm sync:puniui`) que copia a versão atual e registra qual é.

## A documentação é o produto

As docs ficam num Storybook publicado, organizado por função: Actions, Inputs, Data display, Feedback, Overlays, Navigation, Layout. Quem procura um componente pensa no que ele faz, não em átomo ou molécula. A cobertura usa o MUI e o Ant Design como referência de quais componentes uma biblioteca completa precisa ter, sem copiar implementação nem conteúdo.

Toda página de componente segue o mesmo modelo, com seções de uso, variações, acessibilidade e API, e um estado no cabeçalho e na barra lateral (_Proposed_, _Beta_, _Done_). Um script, `pnpm check:pages`, falha o CI se uma página não tiver as seções ou o estado. Componente novo entra como Beta: a API ainda pode mudar, e o estado diz isso a quem usa.

## Um nome por conceito

As props seguem uma regra só: o mesmo conceito tem o mesmo nome em todo componente. Estados usam o nome do atributo HTML (`disabled`, `open`, `selected`), valores vêm em pares `value` e `defaultValue`, callbacks são `on*` com o valor primeiro, e todo componente repassa os atributos HTML e aceita `className`. Quem conhece um componente consegue adivinhar as props do próximo, e uma pessoa (ou uma IA) que escreve um componente novo tem uma regra para seguir, em vez de copiar o vizinho mais próximo.

Chip e Tag, por exemplo, ficaram separados por essa lógica: Chip é para o que se clica, alterna ou fecha; Tag é para mostrar um valor (um preço, uma duração) que não se aperta.

## Mobile first e acessível por padrão

- **Mobile first:** uma revisão do projeto inteiro em 375px e 320px derrubou as páginas com overflow de mais de cem para poucas, e os alvos de toque de Checkbox e Radio cresceram para 40px.
- **axe em toda história:** o CI roda o axe nas mais de 400 histórias, no tema claro e no escuro, e bloqueia o merge se houver violação.
- **Movimento reduzido:** as animações (gaveta, accordion, a barra de navegação inferior) respeitam `prefers-reduced-motion`.
- **Testes:** Vitest e Testing Library nos componentes, oxlint e knip, e um relatório de tamanho por componente.

## Docs para ferramentas de IA

O build gera um `llms.txt` e um `llms-full.txt` com a documentação em texto, e o repositório tem uma skill do Claude Code. Um assistente que escreve uma tela com a PuniUI lê as mesmas regras de props e de acessibilidade que uma pessoa leria, em vez de adivinhar pela implementação.

## O que falta

A PuniUI ainda não tem distribuição: o próximo passo é um registry do shadcn/ui (e talvez um pacote npm) e critérios para promover páginas de Beta para Done, como API estável, seção de acessibilidade, teste de teclado e conferência no celular. Hoje ela já roda em produção no lisbondance.com, que é o melhor teste que uma biblioteca pode ter.

Docs: [carloshrabelo.dev/puniui](https://carloshrabelo.dev/puniui/) · Código: [github.com/carloshrabelo/puniui](https://github.com/carloshrabelo/puniui)
