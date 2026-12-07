# Sprint 03 — Implementação de Insights financeiros, segurança e testes

**Responsável:** Calebe Mesquita<br>
**Módulo principal:** Insights financeiros da residência<br>
**OpenSpec:** [SPEC-007 — Insights financeiros](../../../../openspec02/spec/007-insights-financeiros/design.md)

## 1. Visão geral

A entrega principal é o painel **Insights financeiros**, que reúne cotas de despesas por período, situação e morador. O backend valida o acesso à residência e agrega os dados autorizados; a interface apresenta filtros, indicadores e comparações. A sprint também inclui correções de autorização residencial, proteção contra tentativas repetidas de login e testes unitários para áreas com cobertura insuficiente.

O código foi preservado em [docs/analise/calebe/sprint-3](../../../analise/calebe/sprint-3/README.md) como recortes de commits diferentes. Os recortes servem para consulta e atribuição; não são uma aplicação independente.

## 2. Insights financeiros

| Camada             | Arquivos                                                                                                                                                                                                                                                                                                     | Responsabilidade                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Página e navegação | [ExpenseInsightsPage](../../../../web/features/expenses/components/ExpenseInsightsPage.tsx), [rota Insights](../../../../web/app/%28private%29/finance/insights/page.tsx), [Financeiro](../../../../web/app/%28private%29/finance/page.tsx) e [AppSidebar](../../../../web/components/layout/AppSidebar.tsx) | Abre Insights em rota própria, oferece retorno ao Financeiro e apresenta filtros, cartões, comparativos, evolução mensal, atrasos e estados vazios ou de erro. |
| Cliente web        | [API de despesas](../../../../web/features/expenses/api/expenses.api.ts)                                                                                                                                                                                                                                     | Consulta o agregado de Insights e serializa período, morador, subgrupo e situação.                                                                             |
| API e validação    | [DTO de filtros](../../../../backend/src/expenses/dto/expense-insights-query.dto.ts) e [controller de despesas](../../../../backend/src/expenses/expenses.controller.ts)                                                                                                                                     | Expõe `GET /expenses/homes/:homeId/insights` e valida os parâmetros da consulta.                                                                               |
| Regras e agregação | [Serviço](../../../../backend/src/expenses/expenses.service.ts) e [repositório](../../../../backend/src/expenses/expenses.repository.ts)                                                                                                                                                                     | Confere a participação ativa e calcula métricas a partir das despesas e cotas que o usuário pode consultar.                                                    |
| Especificação      | [Requisitos](../../../../openspec02/spec/007-insights-financeiros/requirements.md), [design](../../../../openspec02/spec/007-insights-financeiros/design.md) e [tarefas](../../../../openspec02/spec/007-insights-financeiros/tasks.md)                                                                      | Registra regras, decisões de cálculo, filtros, critérios de aceitação e tarefas da funcionalidade.                                                             |

As métricas distinguem o valor integral de uma conta do valor devido por cada morador. A tela também informa despesas sem rateio, agrupa as cotas pelo vencimento e trata o estado pago como a marcação atual no sistema, sem apresentá-lo como confirmação bancária.

## 3. Segurança residencial e autenticação

### Autorização residencial

- Quando não há política salva, criação e edição de conteúdo residencial usam a política padrão `LIDERES`.
- A checagem da permissão efetiva foi aplicada aos avisos da casa e às operações de lista de compras.
- As respostas da API e os controles da interface refletem o acesso efetivo do morador.
- O recorte de autorização está em [serviços de residência, Home e lista de compras](../../../analise/calebe/sprint-3/seguranca-autorizacao/).

### Proteção de autenticação

- Cinco senhas inválidas acionam bloqueio temporário de 15 minutos; um login válido limpa o contador.
- Durante o bloqueio, a resposta não revela se a conta existe ou está bloqueada.
- O guard global limita as requisições a 120 por minuto.
- Serviço, repositórios, composição do módulo e limitador estão registrados em [seguranca-autenticacao](../../../analise/calebe/sprint-3/seguranca-autenticacao/).

## 4. Ampliação da cobertura unitária

Foram adicionados ou ampliados testes de autenticação e recuperação de senha, quartos, tarefas e trocas, além de clientes e componentes web de despesas, pets, residências e tarefas. Nesta revisão, Insights também recebeu testes do agregado e autorização no backend, da consulta no repositório, do contrato HTTP e do cliente web. Os testes do Insights estão em [backend](../../../../backend/test/unit/expenses/expenses.insights.service.spec.ts), [escopo do repositório](../../../../backend/test/unit/expenses/expenses.insights.repository.spec.ts), [API HTTP](../../../../backend/test/expenses.e2e-spec.ts) e [cliente web](../../../../web/features/expenses/api/__test__/expenses.api.test.ts). A lista dos testes unitários anteriores preservados está em [cobertura-testes-unitarios](../../../analise/calebe/sprint-3/cobertura-testes-unitarios/).

## 5. Rastreabilidade

- [Requisitos desta entrega](requisitos.md) e [testes e resultados](testes.md).
- [SPEC-007 — Insights financeiros](../../../../openspec02/spec/007-insights-financeiros/requirements.md) e [tarefas](../../../../openspec02/spec/007-insights-financeiros/tasks.md).
- [Resumo dos recortes e commits](../../../analise/calebe/sprint-3/README.md) e [relatório geral de testes](../../../relatorio-testes.md).
