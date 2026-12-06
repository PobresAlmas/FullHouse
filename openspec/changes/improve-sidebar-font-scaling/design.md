# Design

## Context

Ver proposta em `proposal.md` e contrato comportamental em `specs/sidebar-font-scaling/spec.md`. A sidebar fica em `web/components/layout/AppSidebar.tsx`. No desktop, os links usam `md:text-sm` e Sair usa `md:text-sm`; os tokens Tailwind `text-sm` e `text-xs` em `web/app/globals.css` são definidos como `0.875rem` e `0.75rem` multiplicados por `--text-scale`. O provider global aplica os fatores `1`, `1.125` e `1.25`. No mobile, navegação usa `text-[10px]`, atualmente definida como `10px * --text-scale`; Sair usa `text-xs`. Portanto, os rótulos desktop chegam a 17,5px e os rótulos mobile a 12,5px em “Muito grande”. A identificação da residência usa `text-xs` (15px em Muito grande). Há testes de comportamento para a navegação em `web/components/layout/__test__/AppSidebar.test.tsx`, mas eles não validam escala nem layout renderizado.

## Goals / Non-Goals

**Goals:**
- Usar bases de 11,5px no mobile e 16px no desktop para navegação/Sair, cerca de 9% menores que os tamanhos inicialmente estimados a partir da opção Muito grande atual; textos de apoio usam 13,5px e o nome do aplicativo 14,5px. Aplicar os fatores 1, 1,125 e 1,25 sobre essas bases.
- Centralizar valores e vincular uma única escala local ao nível global, sem tocar nos fatores globais nem aplicar `--text-scale` em duplicidade.
- Ajustar o espaço só onde necessário para acomodar os textos maiores, mantendo navegação, ícones e identidade visual.

**Non-Goals:**
- Alterar a persistência, controles, endpoint ou valores da preferência; mudar tipografia fora da sidebar; escalar ícones; redesenhar ou reorganizar a navegação.

## Decisions

- Definir tokens CSS da sidebar para a escala normalizada e bases por contexto responsivo, em vez de repetir condições por item. Os fatores locais devem equivaler aos fatores globais (1, 1,125, 1,25) uma só vez; como os tokens Tailwind padrão já incorporam `--text-scale`, os textos gerenciados pelos novos tokens não devem usar simultaneamente outro token escalado.
- Vincular a escala local à preferência vigente no elemento raiz ou ao valor equivalente exposto pelo provider, sem criar estado ou persistência próprios. Preferir uma variável CSS derivada dos valores já expostos pelo atributo `data-text-size` ou tornar a escala global disponível à sidebar de modo normalizado.
- Aplicar os tokens compartilhados a rótulos, ação Sair e identificação do aplicativo/residência preservando a hierarquia existente. Manter os mesmos ícones e reservar ajustes de altura, largura, espaçamento e quebra/rolagem a casos observados no layout responsivo.
- Alternativa considerada: ampliar diretamente `text-[10px]` ou mudar `text-sm` para outro tamanho. Rejeitada porque mantém valores dispersos e mistura tokens que já recebem a escala global com valores arbitrários, dificultando garantir ausência de dupla escala.
- Validar a resposta dos três níveis com testes unitários/DOM dos tokens e testes visuais ou de navegador em viewports representativos; os testes unitários atuais não medem layout real.

## Risks / Trade-offs

- [A nova base pode tornar a sidebar mais alta em telas pequenas] → Verificar os três níveis em viewport estreito e permitir rolagem vertical existente; ajustar espaçamentos somente se necessário.
- [Tokens Tailwind podem já aplicar escala global aos estilos legados] → Migrar todos os textos cobertos para tokens da sidebar sem combinar com classes `text-*` escaladas e verificar estilos computados nos três níveis.

## Migration Plan

Não há migração de dados nem deploy coordenado: a mudança usa a preferência existente e CSS/client state. Rollback consiste em reverter os tokens e classes da sidebar, sem afetar valores salvos ou controles de acessibilidade.
