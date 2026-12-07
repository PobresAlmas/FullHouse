# Sprint 03 — Requisitos de Insights financeiros, segurança e testes

**Responsável:** Calebe Mesquita<br>
**Módulo principal:** Insights financeiros da residência<br>
**OpenSpec:** [SPEC-007 — Insights financeiros](../../../../openspec02/spec/007-insights-financeiros/requirements.md)

## 1. Objetivo

Permitir que moradores autorizados compreendam a distribuição das cotas das despesas da casa, acompanhem valores pagos, pendentes e atrasados e filtrem a análise. Como entregas complementares, aplicar as permissões efetivas nas operações residenciais, reduzir tentativas repetidas de login e ampliar testes de regressão em módulos com cobertura insuficiente.

## 2. Requisitos funcionais

| Referência                                     | Comportamento                                                                                                                                                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF01–RF02 — Página e acesso                    | Disponibilizar `/finance/insights` no contexto da residência. O servidor exige participação ativa e aplica as regras de visibilidade de despesas e subgrupos.                                   |
| RF03–RF04 — Filtros                            | Filtrar por período, participação, subgrupo e situação da cota. Rejeitar datas inválidas e IDs que não pertençam ao escopo autorizado.                                                          |
| RF05–RF09 — Indicadores financeiros            | Exibir resumo, valores por morador, evolução pelo vencimento, cotas atrasadas e despesas sem rateio, sem confundir cota individual com o valor integral da conta.                               |
| RF10–RF11 — Estados e demonstração             | Diferenciar carregamento, erro, residência ausente, resultado vazio e dados parciais. A SPEC também define dados locais identificados como demonstração.                                        |
| RF12–RF14 — Gráficos, navegação e preferências | Comparar percentuais pagos e atrasos por morador, incluir Insights na navegação e permitir personalizar os blocos apresentados.                                                                 |
| Autorização residencial                        | Aplicar a política efetiva de criação e edição de conteúdo residencial nos avisos da casa e nas operações da lista de compras; usar `LIDERES` como padrão quando não houver configuração salva. |
| Proteção de autenticação                       | Bloquear a conta por 15 minutos após cinco senhas inválidas, limpar o contador após login válido, responder de forma genérica durante o bloqueio e limitar requisições a 120 por minuto.        |
| Regressão automatizada                         | Acrescentar ou ampliar testes unitários para regras de autenticação, quartos, tarefas, despesas, pets, residências e componentes web relacionados.                                              |

## 3. Critérios de aceitação

1. Um membro ativo consulta apenas dados financeiros autorizados da residência. Filtros de período, morador, subgrupo e situação atualizam as visualizações correspondentes.
2. Os totais distinguem cotas individuais de contas inteiras quitadas. Rateios ausentes são informados sem atribuição estimada a moradores.
3. A navegação permite abrir e retornar de Insights, e os blocos personalizáveis podem ser ocultados e restaurados sem alterar os filtros ou cálculos.
4. Operações residenciais protegidas respeitam a política efetiva e usam `LIDERES` quando ainda não há política salva.
5. A autenticação aplica o bloqueio e o limite global descritos; os testes de regressão cobrem os casos adicionados nesta entrega.

## 4. Rastreabilidade

- [Implementação](implementacao.md) e [testes](testes.md).
- [Requisitos e critérios da SPEC-007](../../../../openspec02/spec/007-insights-financeiros/requirements.md), [design](../../../../openspec02/spec/007-insights-financeiros/design.md) e [tarefas](../../../../openspec02/spec/007-insights-financeiros/tasks.md).
- [Resumo da entrega de código e commits](../../../analise/calebe/sprint-3/README.md).
