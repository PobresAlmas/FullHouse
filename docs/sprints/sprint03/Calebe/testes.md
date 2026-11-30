# Sprint 03 — Testes de Insights, segurança e cobertura

**Responsável:** Calebe Mesquita<br>
**Módulo principal:** Insights financeiros da residência<br>
**OpenSpec:** [SPEC-007](../../../../openspec02/spec/007-insights-financeiros/tasks.md)

## 1. Objetivo e estado da verificação

Os testes verificam o cálculo do agregado financeiro, os filtros de morador e subgrupo, a autorização por residência, o contrato HTTP e o cliente web. Também são executados os demais testes unitários de despesas para detectar regressões nos fluxos já existentes.

As execuções desta revisão passaram: **73 testes unitários** em despesas, **12 testes HTTP** de despesas e **8 testes web** do painel e do cliente de despesas. A suíte web precisou ser executada com Node 22; com o Node 20.19.2 disponível diretamente no ambiente, o `jsdom` falhou antes de carregar os testes (`webidl.util.markAsUncloneable is not a function`).

## 2. Matriz de testes funcionais

| ID   | Cenário                                           | Resultado esperado                                                                                                                                                                       | Referência automatizada                                                                                                                                                                              |
| ---- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CT01 | Abrir Insights e mudar o período                  | O painel consulta o mês atual, permite abrir o próximo mês e atualiza os dados ao voltar à página.                                                                                       | [Testes do painel](../../../../web/features/expenses/components/__test__/ExpenseInsightsPage.test.tsx)                                                                                               |
| CT02 | Consultar a API de Insights                       | O cliente envia período, morador, subgrupo e situação na rota da residência e devolve a resposta do agregado.                                                                            | [Teste do cliente web](../../../../web/features/expenses/api/__test__/expenses.api.test.ts)                                                                                                          |
| CT03 | Calcular cotas e contas da casa                   | Totais em centavos, percentuais, série mensal e atrasos são calculados; contas inteiras pagas e despesas sem rateio ficam separadas das cotas.                                           | [Testes de serviço](../../../../backend/test/unit/expenses/expenses.insights.service.spec.ts)                                                                                                        |
| CT04 | Aplicar filtros e período                         | Situação e morador filtram as cotas; datas impossíveis, ordem invertida e períodos acima de 120 meses são rejeitados.                                                                    | [Testes de serviço](../../../../backend/test/unit/expenses/expenses.insights.service.spec.ts)                                                                                                        |
| CT05 | Restringir dados à residência e subgrupo visíveis | Sem vínculo ativo, participação fora da residência ou subgrupo não visível, o serviço não consulta o agregado. A consulta do banco limita residência, período e despesas não canceladas. | [Testes de serviço](../../../../backend/test/unit/expenses/expenses.insights.service.spec.ts) e [testes do repositório](../../../../backend/test/unit/expenses/expenses.insights.repository.spec.ts) |
| CT06 | Acessar a rota HTTP                               | A rota exige autenticação, valida formato dos filtros e encaminha a consulta válida ao serviço.                                                                                          | [Teste HTTP de despesas](../../../../backend/test/expenses.e2e-spec.ts)                                                                                                                              |

## 3. Arquivos de teste

| Suíte                 | Arquivos e escopo                                                                                                                                                                                                       |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend — serviço     | [expenses.insights.service.spec.ts](../../../../backend/test/unit/expenses/expenses.insights.service.spec.ts): cálculos, filtros, datas inválidas, autorização, despesas sem rateio e percentuais sem divisão por zero. |
| Backend — repositório | [expenses.insights.repository.spec.ts](../../../../backend/test/unit/expenses/expenses.insights.repository.spec.ts): participação na residência, visibilidade de subgrupo e condições da consulta de despesas.          |
| Backend — HTTP        | [expenses.e2e-spec.ts](../../../../backend/test/expenses.e2e-spec.ts): autenticação e validação do endpoint. O teste HTTP substitui o serviço por mock; o cálculo é coberto nos testes unitários do serviço.            |
| Frontend — painel     | [ExpenseInsightsPage.test.tsx](../../../../web/features/expenses/components/__test__/ExpenseInsightsPage.test.tsx): período seguinte, estado vazio e atualização ao recuperar foco.                                     |
| Frontend — API        | [expenses.api.test.ts](../../../../web/features/expenses/api/__test__/expenses.api.test.ts): envio dos parâmetros do agregado e resposta do cliente.                                                                    |

## 4. Execuções desta revisão — 29/11/2026

### Backend — suíte unitária de despesas

```bash
pnpm --dir backend exec vitest run test/unit/expenses
```

**Resultado:** 7 arquivos e **73 testes aprovados**. Os dois novos arquivos de Insights respondem por **15 testes**.

### Backend — cobertura dos arquivos do agregado

```bash
cd backend
pnpm exec vitest run test/unit/expenses --coverage \
  --coverage.include=src/expenses/expenses.service.ts \
  --coverage.include=src/expenses/expenses.repository.ts \
  --coverage.reporter=text \
  --coverage.reportsDirectory=/tmp/fullhouse-expenses-coverage
```

**Resultado:** os mesmos 7 arquivos e 73 testes passaram. Com a suíte unitária de despesas, a medição dos dois arquivos de produção ficou assim:

| Arquivo                  | Statements | Branches | Funções |     Linhas |
| ------------------------ | ---------: | -------: | ------: | ---------: |
| `expenses.service.ts`    |     80,29% |   66,08% |  83,92% | **81,22%** |
| `expenses.repository.ts` |     61,13% |   43,40% |  56,92% | **62,98%** |

Esses percentuais cobrem os dois arquivos selecionados, incluindo outros métodos financeiros além de Insights. O serviço ficou em 81,22% de linhas e o repositório em 62,98%; a medição não isola apenas as linhas novas.

Para comparar o efeito dos testes novos, a mesma medição foi repetida usando apenas os cinco arquivos unitários de despesas que já existiam, com 58 testes. Ao incluir os dois arquivos de Insights, os resultados mudaram assim:

| Arquivo                  | Linhas antes → depois |        Variação | Branches antes → depois |        Variação |
| ------------------------ | --------------------: | --------------: | ----------------------: | --------------: |
| `expenses.service.ts`    |       35,51% → 81,22% | **+45,71 p.p.** |         36,36% → 66,08% | **+29,72 p.p.** |
| `expenses.repository.ts` |       60,22% → 62,98% |  **+2,76 p.p.** |         42,85% → 43,40% |  **+0,55 p.p.** |

Essa comparação usa os mesmos arquivos de produção e o mesmo comando de cobertura; a única diferença é a inclusão dos dois novos arquivos de teste do Insights.

### Backend — endpoint HTTP

```bash
pnpm --dir backend run test:e2e test/expenses.e2e-spec.ts
```

**Resultado:** 1 arquivo e **12 testes aprovados**. O serviço é simulado nessa suíte; persistência e agregação são conferidas pelas suítes unitárias.

### Frontend — painel e cliente API

Execute dentro de `web/` com Node 22:

```bash
npm exec --yes --package=node@22 -- node ./node_modules/vitest/vitest.mjs run \
  'features/expenses/components/__test__/ExpenseInsightsPage.test.tsx' \
  'features/expenses/api/__test__/expenses.api.test.ts'
```

**Resultado:** 2 arquivos e **8 testes aprovados**. A mesma execução com o Node 20.19.2 padrão parou antes dos testes por incompatibilidade do `jsdom` com `undici`; usando Node 22, os testes passaram sem alterações no código do painel.

### Formatação e lint

Prettier e ESLint passaram nos arquivos de teste alterados do backend e frontend.

## 5. Referência da cobertura global anterior

O [relatório geral de testes](../../../relatorio-testes.md), atualizado em 15/11/2026, registra a linha de base anterior ao painel de Insights: backend com 375 testes e frontend com 208 testes, além das respectivas medições globais. Esses números descrevem o projeto naquela revisão e não foram atualizados pelos testes deste documento.

Os testes unitários das outras frentes de cobertura da sprint estão preservados em [docs/analise/calebe/sprint-3/cobertura-testes-unitarios](../../../analise/calebe/sprint-3/cobertura-testes-unitarios/). Os recortes históricos de código não são aplicações independentes executáveis.

## 6. Pendências de validação

A tarefa T12 da [SPEC-007](../../../../openspec02/spec/007-insights-financeiros/tasks.md) permanece aberta: ela pede uma revisão da implementação contra todos os critérios CA01–CA10. Os testes adicionados cobrem cálculos, autorização, filtros e contrato do endpoint; não substituem a revisão visual completa de acessibilidade e responsividade.
