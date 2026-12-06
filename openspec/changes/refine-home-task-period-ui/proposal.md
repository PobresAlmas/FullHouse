# Proposal

## Why

O seletor de período e o resumo de tarefas da Home já funcionam, mas sua apresentação e a ação de conclusão não refletem a referência visual: as tarefas usam um ícone decorativo em vez de um controle claro, enquanto o cartão de preferências tem elementos explicativos e seletores que podem ser simplificados. O refinamento torna esses dois pontos mais discretos e acessíveis sem alterar a preferência salva, as regras de tarefas ou a arquitetura existente.

## What Changes

- Refinar as linhas do cartão de tarefas da Home, usando checkbox interativo somente para tarefas que o usuário pode concluir, com estados de pendente/concluída, carregamento, foco e erro.
- Reutilizar a operação de conclusão existente, impedir ações duplicadas e evitar navegação acidental ao interagir com o checkbox; preservar chevron, título, período, responsável, contador e link.
- Simplificar o cartão “Personalização da Home” e apresentar Hoje, Esta semana e Este mês como opções horizontais de seleção única, responsivas e acessíveis, sem descrições adicionais.
- Preservar a preferência individual, sua persistência e sincronização entre Home e Configurações, além das regras de recorrência e rodízio já existentes.

## Capabilities

### New Capabilities
- `home-task-panel`: apresentação e interação do painel de tarefas da Home e controle da preferência de período relacionada.

### Modified Capabilities

## Impact

- Componentes: `web/features/home/components/HomePage.tsx`, `web/features/profile/components/HomeTaskPeriodCard.tsx`, `web/features/profile/components/HomeTaskPeriodControl.tsx` e a integração já existente em `web/features/settings/components/PreferencesPanel.tsx`.
- Reutilizar APIs e serviços de tarefas já existentes, incluindo conclusão de tarefas pessoais e da casa; não mudar endpoints, migrations, cálculo dos períodos ou dependências.
- Atualizar testes dos componentes da Home e Preferências para cobrir estados, permissões, acessibilidade, persistência e sincronização. Validar com testes relacionados, lint, TypeScript e build conforme scripts disponíveis.

