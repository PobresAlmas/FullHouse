# Design

## Context

Ver `proposal.md` para motivação e `specs/home-task-period/spec.md` para o contrato funcional. A Home é `HomePage` e carrega tarefas dos modos Casa e Pessoal; a tela de configurações oculta Preferências para usuários sem residência, portanto o novo card pessoal também precisa ser acessível em Geral nesse estado sem expor configurações residenciais; `getHomeTaskMetrics` em `home-metrics.ts` já usa o fuso `America/Fortaleza` e define a semana iniciando na segunda-feira. Preferências Gerais é renderizada por `PreferencesPanel`, enquanto os endpoints existentes de preferências em `ResidencesController` e `ResidenceAccessService` persistem dados por casa em `preferencia_residencia`. O modelo `usuario` não possui atualmente preferências pessoais.

## Goals / Non-Goals

**Goals:**
- Acrescentar preferência durável vinculada ao usuário autenticado e fornecer leitura/atualização compartilhada entre os dois pontos da interface.
- Derivar listas por intervalo civil explícito sem alterar as demais métricas/cards ou os filtros de autorização já existentes.
- Preservar o valor DAY para todos os usuários na implantação inicial.

**Non-Goals:**
- Mudar a API de preferências de residência ou transformar preferências pessoais em configurações coletivas.
- Modificar recorrência, regras de acesso a tarefas ou outros cards da Home.
- Adicionar uma biblioteca de estado ou de seleção.

## Decisions

1. **Persistir um campo no usuário e expor endpoint autenticado de preferência pessoal.** O usuário é a unidade dona do valor e a tabela atual de preferências por residência possui chave composta usuário/casa; reusá-la faria a seleção variar com a casa e não funcionaria adequadamente no modo Pessoal. Um campo enum/string validado no modelo `usuario`, com default `DAY` no banco e API que obtém o ID exclusivamente de `CurrentUser`, é a menor mudança coerente. Criar migration aditiva com default para registros existentes; não aceitar userId no payload. Alternativa considerada: nova tabela de preferências pessoais, que adiciona entidade e relação para apenas um valor simples.

2. **Manter API própria de perfil/preferências pessoais, separada da rota por residência.** Acrescentar leitura e atualização autenticadas no módulo `users` existente, próximo às rotas `/users/me`, usando DTO fechado e o cliente HTTP existente. Isso evita exigir residência selecionada e mantém a semântica do escopo pessoal. A autorização será sempre derivada do JWT.

3. **Aplicar o mesmo estado de preferência nos dois locais e tratar erro com rollback.** A Home e Preferências Gerais devem consultar e gravar a mesma API/estado canônico já usado pela aplicação; enquanto a consulta inicial estiver pendente, não apresentar uma opção transitória divergente. Mudança otimista atualiza rótulo/lista; falha apresenta feedback e reverte para o último valor confirmado. Evitar controles locais independentes que possam dessincronizar.

4. **Filtrar pelas datas de vencimento locais com intervalos inclusivo/exclusivo.** Reutilizar `HOME_TIME_ZONE` e `dayInBusinessTime`; representar intervalo como início inclusivo e próximo limite exclusivo: dia atual/amanhã, segunda-feira/próxima segunda-feira, primeiro dia do mês/próximo mês. Incluir datas no formato civil dentro do intervalo, não misturar overdue e manter separado o cálculo de métricas semanais existentes. Meses e viradas de ano são derivados por aritmética UTC sobre strings de data para evitar deslocamentos de horário local.

5. **Preservar contexto e regras de tarefa atuais.** A seleção de período atua sobre as tarefas que Home já recebeu pelos caminhos autenticados de residência ou pessoal; não altera consultas, permissões, geração de recorrências nem critérios de visibilidade. A lista do card será filtrada localmente por período, removendo tarefas concluídas/canceladas conforme o comportamento atual das tarefas destacadas.

## Risks / Trade-offs

- [Nova migration enum/campo pode divergir do padrão SQL do repositório] → Conferir convenções Prisma/migrations e validar migration em banco de desenvolvimento antes da implantação.
- [Preferência pode aparecer divergente durante carregamento ou falha] → Compartilhar fonte de estado, distinguir valor carregado de pendente e testar rollback/atualização cruzada.
- [Filtro local depende dos dados que Home já busca] → Conservar as consultas atuais e confirmar que elas fornecem os mesmos registros autorizados; se um limite do backend reduzir resultados, especificar filtro de período server-side sem relaxar autorização.
- [Fuso ou fronteira civil pode deslocar uma tarefa] → Usar timezone da aplicação e testes de dia, segunda/domingo, mês e ano em fronteiras.

## Migration Plan

1. Adicionar coluna de preferência pessoal ao usuário com default `DAY`, migration aditiva e atualização do cliente Prisma.
2. Implantar API autenticada de leitura/atualização antes ou junto com o frontend; registros existentes leem `DAY` sem backfill destrutivo.
3. Implantar controles de Configurações e Home e verificar sessão nova, usuário sem casa e contextos Casa/Pessoal.
4. Rollback do frontend/API pode preceder remoção da coluna; se necessário reverter migration apenas após confirmar que não há versões da aplicação usando o campo. Como o campo é aditivo e não muda dados existentes, rollback não requer restauração de dados antigos.

## Open Questions



