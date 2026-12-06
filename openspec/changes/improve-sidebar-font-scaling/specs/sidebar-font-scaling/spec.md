# Spec Delta

## Purpose

Esta capacidade torna os rótulos da navegação principal e os textos de apoio da sidebar legíveis em conjunto com a preferência global de tamanho de texto, mantendo o restante da aplicação sob sua escala atual.

## ADDED Requirements

### Requirement: A sidebar usa uma escala acessível própria integrada à preferência global
Os textos da sidebar principal SHALL usar uma base tipográfica ampliada, ligeiramente menor que a estimativa inicial baseada no tamanho atual em “Muito grande”: 11,5px para navegação em viewport móvel e 16px em viewport desktop. Os textos de apoio e identificação SHALL preservar sua hierarquia com bases de 13,5px e 14,5px, respectivamente. A escala SHALL acompanhar a preferência global em três níveis: Padrão na base, Grande em 112,5% e Muito grande em 125% da base. A preferência SHALL ser aplicada uma única vez à tipografia da sidebar.

#### Scenario: Preferência Padrão
- **WHEN** o usuário seleciona Padrão
- **THEN** os rótulos de navegação e a ação Sair usam 11,5px em viewport móvel ou 16px em viewport desktop

#### Scenario: Preferência Grande
- **WHEN** o usuário seleciona Grande
- **THEN** a tipografia da sidebar usa 112,5% da nova base

#### Scenario: Preferência Muito grande
- **WHEN** o usuário seleciona Muito grande
- **THEN** a tipografia da sidebar usa 125% da nova base, sem reaplicar a ampliação global sobre uma base já escalada

#### Scenario: Alteração da preferência nos controles existentes
- **WHEN** o usuário altera a preferência pelo controle Aa ou pelas configurações gerais
- **THEN** os textos da sidebar refletem a nova opção imediatamente e permanecem sincronizados com os demais textos globais

### Requirement: A mudança tipográfica fica restrita à sidebar
O sistema SHALL preservar a escala tipográfica global existente para todo conteúdo fora da sidebar, incluindo páginas internas, tabelas, formulários, dashboards e modais.

#### Scenario: Conteúdo externo à sidebar
- **WHEN** a preferência de texto é alterada
- **THEN** o conteúdo fora da sidebar mantém exatamente o comportamento de escala global já existente, sem receber a nova base tipográfica da sidebar

### Requirement: A sidebar ampliada permanece utilizável
A sidebar SHALL manter seus ícones, ordem e navegação, cores e estados de hover, foco e seleção, rolagem e adaptação a telas pequenas; os textos da aplicação e da residência SHALL preservar a hierarquia visual ao acompanhar a preferência quando aplicável.

#### Scenario: Rótulos ampliados em viewport estreito
- **WHEN** a sidebar é exibida em uma tela pequena com qualquer opção de texto
- **THEN** ícones, rótulos e botão Sair permanecem alinhados, legíveis e acionáveis, sem sobreposição ou corte indevido

#### Scenario: Sidebar em tema claro ou escuro e com teclado
- **WHEN** o usuário navega pela sidebar em qualquer tema usando mouse ou teclado
- **THEN** os estados visuais e o foco permanecem perceptíveis e a tipografia ampliada não cobre controles adjacentes

#### Scenario: Recarregamento da aplicação
- **WHEN** a aplicação é recarregada após uma preferência ter sido salva
- **THEN** a sidebar reaplica o nível escolhido por meio da preferência global persistida do usuário
