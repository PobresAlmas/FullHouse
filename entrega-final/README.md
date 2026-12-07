# Entrega final — Calebe Mesquita

Este diretório reúne os recortes de código e as especificações das três sprints, com uma pasta separada para cada sprint. Os documentos de implementação e testes originais foram copiados para `documentacao-de-origem/` como rastreabilidade.

## Organização e método

| Sprint | Método registrado para a entrega | Conteúdo |
| --- | --- | --- |
| [Sprint 01](sprint01/) | Especificação convencional, sem framework OpenSpec | Despensa virtual: especificação funcional e código de backend, frontend, testes e migrações. |
| [Sprint 02](sprint02/) | SDD com OpenSpec | Categorias da despensa e lista de compras, cada uma em sua change OpenSpec completa, mais os recortes de código correspondentes. |
| [Sprint 03](sprint03/) | SDD em Markdown, sem a estrutura de framework OpenSpec | Insights financeiros, segurança residencial e de autenticação e ampliação dos testes. |
| [Complemento](complemento-fora-das-sprints/) | OpenSpec, fora do recorte das três sprints acima | Inicialização local, carga de demonstração e scripts `start`/`stop`, também atribuídos ao Calebe no histórico. |

A especificação da Sprint 01 formaliza RF022/US020 e os critérios registrados nos documentos da sprint. A Sprint 02 recupera as duas changes originais do histórico Git, pois elas não estão mais no diretório OpenSpec principal. Para a Sprint 03, o pacote usa documentos SDD convencionais (`requisitos.md`, `design.md` e `tarefas.md`), conforme solicitado. O repositório também guarda uma versão OpenSpec histórica de Insights em `openspec02/spec/007-insights-financeiros/`; ela serviu como fonte de rastreabilidade, não como estrutura desta entrega.

## Origem dos recortes

- Sprint 01: snapshot do merge `b47147c`.
- Sprint 02: código do merge `baf136f`; changes OpenSpec extraídas de `97c86cb^`, antes da remoção dos arquivos de `openspec/changes/`.
- Sprint 03: snapshots dos commits `b97ee26` (Insights), `e1abb9f` (autorização), `ca13301`/`a73a6c9` (autenticação e limite de requisições) e `f22e2cc` (testes e documentação).
- Complemento local: `6abbcc8` (scripts/runtime e SPEC-008) e `f9b400d` (dados de demonstração).

Os diretórios `codigo/` são recortes históricos das partes relacionadas ao trabalho do Calebe. Eles não formam aplicações isoladas: dependências e módulos compartilhados continuam no projeto principal. Os arquivos não foram alterados para simular uma execução independente.
