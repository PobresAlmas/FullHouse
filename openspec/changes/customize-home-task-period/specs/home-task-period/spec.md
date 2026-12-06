# Spec Delta

## Purpose

Permite que cada usuário personalize o período de tarefas mostrado na Home, com a mesma preferência disponível nas configurações e no próprio card.

## ADDED Requirements

### Requirement: Preferência individual para o período de tarefas da Home
O sistema SHALL manter para cada usuário autenticado um período padrão de tarefas da Home entre `DAY`, `WEEK` e `MONTH`, usando `DAY` quando ainda não houver preferência cadastrada. A leitura e a atualização SHALL identificar o usuário pela sessão autenticada, sem aceitar identidade arbitrária enviada pelo cliente, e SHALL persistir o valor entre sessões e dispositivos.

#### Scenario: Usuário sem preferência
- **WHEN** um usuário autenticado consulta sua preferência e ainda não possui valor salvo
- **THEN** o sistema retorna `DAY`

#### Scenario: Atualização e leitura persistentes
- **WHEN** um usuário autenticado salva `WEEK` ou `MONTH` e consulta a preferência em outra sessão
- **THEN** o sistema retorna o valor salvo para esse mesmo usuário

#### Scenario: Preferências isoladas
- **WHEN** dois usuários autenticados salvam períodos diferentes
- **THEN** cada usuário recebe somente a própria preferência

#### Scenario: Período inválido
- **WHEN** o cliente tenta salvar um valor diferente de `DAY`, `WEEK` ou `MONTH`
- **THEN** a atualização é rejeitada e a preferência previamente salva permanece inalterada

### Requirement: Configurar a preferência em Preferências Gerais
O sistema SHALL apresentar em Configurações > Preferências > Geral um card “Personalização da Home”, com a descrição “Escolha como as tarefas serão exibidas na página inicial” e o campo “Período das tarefas na Home”. O controle SHALL oferecer seleção mutuamente exclusiva entre Hoje, Esta semana e Este mês e refletir a preferência persistida do usuário.

#### Scenario: Carregamento da preferência
- **WHEN** a tela Geral carrega a preferência do usuário
- **THEN** o controle mostra o período salvo, ou Hoje enquanto o valor padrão `DAY` está sendo resolvido, sem substituir temporariamente um valor já carregado por uma escolha incorreta

#### Scenario: Alteração em Configurações
- **WHEN** o usuário seleciona outro período no card de personalização
- **THEN** a preferência pessoal é persistida e a Home passa a usar o mesmo valor

### Requirement: Exibir tarefas no período escolhido na Home
O card de tarefas SHALL usar o período da preferência individual e apresentar o título correspondente: “Tarefas de hoje”, “Tarefas desta semana” ou “Tarefas deste mês”. O próprio card SHALL permitir mudar o período e persistir a alteração, sincronizando a seleção com Configurações. A mudança SHALL manter os filtros de autorização, escopo pessoal/residencial, responsabilidade, visibilidade, conclusão e recorrência já aplicáveis às tarefas. Tarefas atrasadas SHALL permanecer fora do período selecionado e o card independente de atrasadas SHALL manter seu comportamento.

#### Scenario: Período diário
- **WHEN** o período `DAY` está selecionado
- **THEN** o card mostra seu título de hoje e somente tarefas ativas com vencimento na data atual da aplicação

#### Scenario: Semana civil atual
- **WHEN** o período `WEEK` está selecionado
- **THEN** o card mostra seu título semanal e tarefas ativas com vencimento de segunda-feira a domingo da semana que contém a data atual, inclusive quando a semana atravessa dois meses

#### Scenario: Mês civil atual
- **WHEN** o período `MONTH` está selecionado
- **THEN** o card mostra seu título mensal e tarefas ativas com vencimento do primeiro ao último dia do mês civil atual, inclusive meses de 28, 29, 30 ou 31 dias

#### Scenario: Sem tarefas no período
- **WHEN** não há tarefas autorizadas e ativas dentro do período selecionado
- **THEN** o card mostra uma mensagem de estado vazio apropriada e não injeta tarefas atrasadas

#### Scenario: Alternar períodos na Home
- **WHEN** o usuário altera o seletor compacto do card de tarefas
- **THEN** o título, a lista e a preferência persistida passam a refletir o novo período, e Configurações mostra a mesma seleção

#### Scenario: Falha ao persistir a alteração
- **WHEN** a atualização do período falha por erro de rede ou persistência
- **THEN** a interface informa a falha e restaura o período anteriormente persistido

#### Scenario: Contextos e permissões
- **WHEN** o card é usado no modo Pessoal ou Casa com um período selecionado
- **THEN** são exibidas somente tarefas que o usuário pode acessar naquele contexto, sem expor dados de usuários ou residências sem autorização
