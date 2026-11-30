# Notas de implementação e rollout

## Migração e deploy

1. Fazer backup conforme o procedimento operacional do ambiente.
2. Aplicar `backend/prisma/migrations/20261129190000_add_recurring_expenses/migration.sql` antes de implantar a versão do backend que lê e grava séries.
3. Implantar backend e, em seguida, frontend. Clientes antigos continuam criando despesas avulsas porque `recurrence` é opcional.
4. A migração é aditiva: despesas existentes recebem `recorrencia_id` e `data_ocorrencia_original` nulos; não há backfill nem alteração de valores/status históricos.

## Rollback

Desativar o worker e reverter backend/frontend. Manter tabela, colunas e dados de recorrência no banco; não remover ocorrências nem executar rollback destrutivo. Se for necessário reimplantar, o cursor persistido retoma o processamento e a chave única por série/data evita duplicação.

## Decisões adaptadas ao repositório

- O schema PostgreSQL fonte está em `backend/prisma/schema.prisma`; o Prisma Client foi regenerado pelo comando do projeto.
- A série e a primeira ocorrência são persistidas na mesma transação. O worker cria ocorrências futuras até o último dia do mês corrente em `America/Fortaleza`, com cursor e lock por série.
- O fluxo ativo de criação financeira fica em `web/app/(private)/finance/page.tsx`, inclusive cadastro por subgrupo. As despesas pessoais usam o caminho próprio no serviço/repositório.
- A frequência/âncora são imutáveis; gestão altera os próximos lançamentos e encerramento mantém o histórico materializado.

## Verificações e limitações conhecidas

- Backend: `pnpm exec vitest run src/expenses test/unit/expenses` — 68 testes passaram; `pnpm run build` passou; ESLint dos arquivos da mudança passou.
- Frontend: `pnpm exec vitest run 'app/(private)/finance' features/expenses` — 28 testes passaram; `pnpm exec tsc --noEmit` passou; ESLint dos arquivos da mudança passou.
- `prisma validate` e `prisma generate` foram executados com sucesso. A migration não foi aplicada em banco neste ambiente.
- Ainda falta teste de integração PostgreSQL para concorrência entre réplicas, rollback de transação, catch-up com banco real e corrida entre alteração/encerramento e geração. O OpenSpec CLI também não foi executado, conforme a decisão de continuar sem OpenSpec CLI.
