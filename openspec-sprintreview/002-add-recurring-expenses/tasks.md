# Tasks

## 1. Verificação e baseline

- [ ] 1.1 Localizar schema Prisma fonte, migrations, manifests e specs existentes no repositório completo; validar change com CLI OpenSpec instalada (`openspec validate add-recurring-expenses --strict`, se suportado).
- [x] 1.2 Mapear formulários efetivamente usados (inline, ExpenseModal e subgrupo), endpoints, queries pessoais/casa, permissões e testes; executar baseline e registrar falhas preexistentes.

## 2. Persistência

- [x] 2.1 Adicionar modelo/enum, FK nullable, data original imutável e índices/unique conforme design.
- [x] 2.2 Criar migration aditiva e regenerar Prisma; verificar dados antigos e soft delete; não editar gerados manualmente.

## 3. Backend

- [x] 3.1 Adicionar DTOs de criação/gestão, separar update de occurrence, validar datas/frequências/escopo e preservar contratos antigos.
- [x] 3.2 Implementar cálculo puro de calendário e cursor; testar dias 29/30/31, bissexto, semanal e limites.
- [x] 3.3 Integrar criação atômica de série + primeira ocorrência nos fluxos HOME/PERSONAL, reutilizando rateios sem refatoração ampla.
- [x] 3.4 Implementar provider de geração, bootstrap/intervalo/shutdown, catch-up, lotes, lock, retry, deduplicação e tratamento de falhas.
- [x] 3.5 Implementar rateios novos, bloqueio e retomada; autorizar gestão e transferência explícita para gestor quando necessário.
- [x] 3.6 Adicionar endpoints de gestão/encerramento, validações e locks; manter edição/exclusão de ocorrência isolada.
- [x] 3.7 Incluir metadados nas respostas pessoais e da casa, inclusive criação/edição/listagem; evitar N+1.

## 4. Frontend

- [x] 4.1 Estender tipos e funções em expenses.api.ts, preservando campos existentes.
- [x] 4.2 Adicionar controles de frequência e final opcional aos formulários ativos, reset, validação, acessibilidade e responsividade.
- [x] 4.3 Integrar payload nos fluxos principal e subgrupo por item; preservar comprovante e status.
- [x] 4.4 Mostrar indicação de recorrência e ação Gerenciar repetição, modal de configuração, estado bloqueado e confirmação de encerramento; distinguir ocorrência de série.
- [x] 4.5 Atualizar dados após ações, preservar tratamento de erro, loading, filtros, calendário e tema existentes.

## 5. Testes e regressão

- [ ] 5.1 Backend: testes existentes de despesas (68 testes aprovados), DTO/calendário; cobertura de integração de permissões e transações segue pendente.
- [ ] 5.2 Integração PostgreSQL: duas réplicas/transações concorrentes, crash/rollback, catch-up, soft delete sem recriação, mudança de limite concorrente e precisão monetária.
- [ ] 5.3 Testar rateios personalizados e iguais, membros removidos, perda de acesso, bloqueio/retomada e inexistência de pagamentos/comprovantes herdados.
- [x] 5.4 Frontend: criação com final opcional e acesso à gestão cobertos por teste; cobertura de temas/responsividade/encerramento segue pendente.
- [ ] 5.5 Regressão: despesas avulsas, pagamentos pessoais/coletivos, subgrupos, comprovantes, lembretes, PDF, insights, calendário e filtros. Confirmar que tarefas e módulos alheios não foram modificados.
- [ ] 5.6 Verificações realizadas: backend expenses Vitest (68), frontend finance/expenses Vitest (28), backend build, frontend tsc e lint dos arquivos alterados. Integração PostgreSQL e validação OpenSpec CLI não executadas.

## 6. Entrega

- [x] 6.1 Revisar diff da implementação de despesas recorrentes; coexistem alterações prévias do workspace e não foram revertidas.
- [x] 6.2 Documentar migração/deploy/rollback não destrutivo, decisões adaptadas ao schema real e limitações em implementation-notes.md. Não arquivar change antes da validação e aprovação.
