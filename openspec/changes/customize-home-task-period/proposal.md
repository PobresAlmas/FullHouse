# Proposal

## Why

A Home atualmente exibe somente tarefas de hoje, sem permitir que cada pessoa escolha um horizonte mais útil para sua rotina. Uma preferência persistida no perfil e acessível também pelo próprio card torna essa visão configurável em qualquer contexto e mantém a experiência consistente entre sessões.

## What Changes

- Adicionar preferência individual de período das tarefas da Home, com `DAY` como padrão e `WEEK`/`MONTH` como opções.
- Disponibilizar leitura e atualização autenticadas da preferência, compartilhadas entre Home e Preferências Gerais.
- Permitir a seleção do período no card de tarefas da Home e exibir tarefas e título correspondentes a dia, semana civil (segunda a domingo) ou mês civil, sem incluir atrasadas.
- Preservar os filtros de contexto, acesso e estado já aplicados às tarefas e manter independentes os demais cards da Home.

## Capabilities

### New Capabilities
- `home-task-period`: Preferência pessoal para período e apresentação das tarefas no card da Home.

### Modified Capabilities

## Impact

- Backend NestJS/Prisma: usuário, API autenticada de preferências pessoais, validação e persistência/migration.
- Frontend Next.js: painel de Preferências Gerais, card de tarefas da Home e cliente/API compartilhado.
- Testes de serviço/API, componentes e limites de datas. As preferências por residência existentes permanecem destinadas às configurações da casa.
