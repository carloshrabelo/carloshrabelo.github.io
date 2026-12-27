---
title: "Lisbon Dance: uma agenda de dança social sem backend"
description: "Como o lisbondance.com junta as agendas de dança de Lisboa num app instalável, rápido e indexável, só com GitHub Pages, GitHub Actions e a API do Google Calendar."
date: 2026-11-17
tags: [React, PWA, SEO, Projetos]
---

Em Lisboa há dança social quase todas as noites: salsa, bachata, kizomba, forró, zouk, tango, swing. A informação existe, mas espalhada em agendas do Google, grupos e perfis. O [lisbondance.com](https://lisbondance.com/) junta tudo numa agenda dia a dia, com filtros por estilo, mapa e funcionamento offline, em parceria com a [Pas de Deux](https://pasdedeux.pt/).

A restrição que guiou o projeto: **nenhum servidor para manter**. O site é estático no GitHub Pages, e o resto é feito por GitHub Actions e pelo navegador.

## De onde vêm os eventos

Os eventos vêm de agendas públicas do Google Calendar, lidas pela API. A principal segue um formato combinado no título (estilo, nome, preço); as outras, como a de tango e a de danças tradicionais, têm cada uma um adaptador que converte o evento para esse formato. O app só conhece um tipo de evento, e uma agenda nova é um adaptador novo.

## Rápido sem servidor: camadas de cache

Esperar a API do Google para mostrar a agenda deixaria a primeira tela lenta. A solução foi _stale-while-revalidate_ em camadas, da mais rápida à mais nova:

| Camada                  | Frescor          | Para quê                                    |
| ----------------------- | ---------------- | ------------------------------------------- |
| HTML do deploy          | diário           | a primeira janela de eventos já vem no HTML |
| Cache salvo no aparelho | da última visita | abrir offline ou ao voltar                  |
| Arquivos do SWR         | até 2 horas      | dados mais novos que o HTML, antes da API   |
| API do Google Calendar  | ao vivo          | revalidação                                 |
| Cache do deploy         | diário           | plano B quando a API falha                  |

Duas Actions mantêm isso. Uma roda todo dia de madrugada: atualiza eventos, locais e promotores e gera de novo o site, com uma página estática por evento e o sitemap. A outra roda a cada duas horas e publica os próximos 15 dias em arquivos pequenos num branch órfão, com um commit só, substituído a cada vez, para o histórico não crescer. O app mostra o que tem na hora e troca se a API trouxer algo diferente.

## A primeira tela

Mesmo com os dados no HTML, o site abria como texto e depois "piscava" quando o React montava. O build agora grava um retrato do app já renderizado (`scripts/snapshot.ts`), e cada página pede de cara o código e as fontes de que precisa. A primeira tela já tem o visual do app.

## Encontrado por quem procura

"Lisbon dance" funcionava na busca, mas "bachata in Lisbon" não. Cada estilo ganhou o seu endereço (`/bachata/`, `/zouk/`…), que é a mesma agenda com o filtro aplicado, e cada página existe em português e em inglês (`/en/`), com hreflang no sitemap. O Google indexa uma versão por endereço e não troca de idioma pelo navegador, então redirecionar para `/` com o filtro tiraria a página da busca.

Junto vieram os dados estruturados: `WebSite`, `Organization`, `BreadcrumbList`, um `ItemList` por estilo e um `DanceEvent` por evento, além de Open Graph por página e idioma.

## Um app, não só um site

- **PWA instalável**, que abre offline com os últimos eventos e se atualiza a cada deploy. O service worker deixa arquivos como `sitemap.xml` e `robots.txt` passarem para o servidor; antes, com o app instalado, o sitemap abria a página de não encontrada.
- **Adicionar ao calendário** sem login e avisos de mudança (horário, local, cancelamento) para os eventos adicionados, guardados no aparelho.
- **Exportar** o dia ou a semana como imagem ou texto, para mandar nos grupos.
- **Analytics sem cookies**, só com cliques marcados por `data-track`. Um teste e2e falha se aparecer um botão sem marcação, então nada novo fica sem medir por esquecimento.

## A UI virou uma biblioteca

Os componentes que nasceram aqui (botões 3D, cantos arredondados, chips de estilo) viraram a [PuniUI](/pt/blog/puniui/). O app agora usa a biblioteca: 404, página de erro e estados vazios saem dos componentes `Result` e `Empty`, e os controles nativos foram trocados pelos da PuniUI.

## Stack

React 19, TypeScript 7, Vite 8, React Router 8, TanStack Query 5 (com o cache persistido para o offline), Zustand 5, Tailwind CSS 4, Leaflet, Workbox, Vitest e Playwright com axe. O código é aberto em [github.com/carloshrabelo/lisbon-social-dances](https://github.com/carloshrabelo/lisbon-social-dances).
