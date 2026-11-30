# Despesas recorrentes

## Why

Internet, aluguel e assinaturas exigem lançamentos repetidos. Hoje o formulário de nova despesa não permite configurar recorrência e o usuário precisa cadastrar cada conta manualmente.

## What Changes

- Adicionar frequência opcional (Não repetir, Semanalmente, Mensalmente, Anualmente) e data final inclusiva opcional, com mensal como sugestão quando ativada.
- Criar série persistente e ocorrências independentes para despesas pessoais e da casa, inclusive subgrupos e rateios.
- Permitir editar uma ocorrência isoladamente, configurar futuras ocorrências e encerrar uma série sem apagar histórico.
- Gerar automaticamente as ocorrências do mês corrente e recuperar meses anteriores ainda não processados, independentemente de pagamentos.
- Preservar contratos existentes, pagamentos, rateios, comprovantes, lembretes, filtros, calendário e relatórios; mudanças aditivas e localizadas.

## Capabilities

### New Capabilities

- `expense-recurrence`: configuração, persistência, geração idempotente, edição e encerramento de séries.

### Modified Capabilities

Nenhuma alteração de semântica às despesas avulsas; integrar a capability nova aos fluxos existentes. Antes de aplicar, verificar se o repositório completo já possui spec equivalente e, se necessário, reconciliar o delta com ela sem duplicar requisitos.

## Impact

Backend NestJS/Prisma/PostgreSQL: módulo expenses e schema/migração. Frontend: tela finance, componentes e API de expenses. Testes direcionados. Não alterar tarefas, autenticação, outros módulos, design system, infraestrutura ou lógica contábil sem necessidade comprovada. Não inclui reajuste automático, cobrança bancária, parcelas, previsão de caixa futura ou notificações recorrentes.
