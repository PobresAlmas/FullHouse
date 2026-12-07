# Especificação de requisitos — Despensa virtual

**Sprint:** 01
**Responsável:** Calebe Mesquita
**Método:** especificação convencional de requisitos
**Requisito de origem:** RF022 — Despensa virtual / US020

## 1. Objetivo

Permitir que moradores registrem os itens de uma residência, identifiquem se cada item é compartilhado ou privado e acompanhem a quantidade disponível e a validade. O objetivo de negócio de RF022/US020 é deixar claro o que pode ser consumido pelos demais moradores.

## 2. Escopo

Inclui a consulta e manutenção da despensa residencial, o cadastro de itens e responsáveis, a movimentação de estoque, a busca e os filtros. A API é consumida pela interface autenticada do FullHouse.

Não inclui o envio de notificações de vencimento. A interface pode destacar itens vencidos ou próximos do vencimento, mas alertas pertencem a RF017/US015. A interface também não oferece uma ação para descarte, embora a API aceite esse tipo de movimentação.

## 3. Usuários e condições de uso

- **Morador ativo:** consulta os itens visíveis na residência a que pertence e executa as operações permitidas pela propriedade do item.
- **Criador do item:** pode administrar o item conforme as regras de propriedade e seu papel na residência.
- **Administrador ou líder:** pode administrar itens comunitários e itens de dono específico conforme as regras abaixo.

Toda chamada exige sessão autenticada e participação ativa na residência indicada. O servidor obtém a identidade da sessão; IDs enviados pelo cliente não concedem acesso por si só.

## 4. Requisitos funcionais

### RF01 — Cadastro de item

O sistema deve permitir registrar nome, categoria, tipo de propriedade, responsável quando aplicável, unidade, quantidade mínima e data de validade. A quantidade inicial maior que zero deve gerar uma movimentação de entrada.

### RF02 — Tipos de propriedade e visibilidade

- **Comunitário:** visível aos moradores da residência; o responsável apresentado é a casa. Moradores ativos podem editar e movimentar; a remoção cabe ao criador ou a administrador/líder.
- **Privado:** associado ao morador que o cadastrou. Somente ele pode consultar, editar, movimentar ou remover o item.
- **Dono específico:** associado ao morador escolhido e apresentado com seu nome. Somente o dono movimenta; dono, criador ou administrador/líder podem editar ou remover.

Itens privados de outra pessoa não podem ser consultados nem alterados pelo usuário atual.

### RF03 — Consulta, edição e remoção

Moradores autorizados devem poder consultar os itens visíveis, editar os campos permitidos e remover itens conforme as regras de propriedade da RF02. A unidade não pode ser alterada após existirem movimentações do item.

### RF04 — Movimentações de estoque

A API deve registrar entrada, consumo ou descarte, com quantidade, autor e data/hora. A interface oferece entrada e consumo. Uma saída maior que o saldo disponível deve ser rejeitada.

### RF05 — Saldo e integridade

O saldo deve ser calculado a partir das movimentações: entradas aumentam a quantidade; consumo e descarte diminuem. A validação e a gravação da saída devem ser atômicas para impedir que operações simultâneas levem o saldo abaixo de zero.

### RF06 — Busca e filtros

A lista deve permitir busca por nome/categoria e filtros por propriedade, itens do usuário, categoria, responsável e situação da validade.

### RF07 — Indicadores visuais

A interface deve destacar estoque baixo quando a quantidade atual for menor ou igual à quantidade mínima e destacar itens vencidos ou com vencimento nos próximos sete dias.

## 5. Requisitos de dados e validação

- O nome e a categoria devem ser normalizados e respeitar os limites definidos pelos DTOs.
- Quantidades devem ser positivas nas movimentações e aceitar no máximo duas casas decimais.
- A data de validade deve usar formato de data estrito e pode ser removida durante a edição.
- Cada item e movimentação devem permanecer associados à residência e ao autor/responsável corretos.
- O registro de movimentações deve preservar o histórico, em vez de substituir diretamente o saldo.

## 6. Interfaces e operações

Todas as operações ficam sob `/residences/:residenceId/pantry` e requerem autenticação:

| Operação | Uso |
| --- | --- |
| `GET /members` | Listar moradores ativos para seleção de responsável. |
| `GET /items` | Consultar itens visíveis, com busca opcional. |
| `POST /items` | Criar item e registrar entrada inicial quando aplicável. |
| `PATCH /items/:itemId` | Atualizar dados cadastrais permitidos. |
| `POST /items/:itemId/movements` | Registrar entrada, consumo ou descarte. |
| `DELETE /items/:itemId` | Remover item se o usuário tiver permissão. |

## 7. Critérios de aceitação

1. Um morador autorizado cadastra um item comunitário e o vê identificado como pertencente à casa.
2. Um item privado só aparece para seu proprietário; outro morador não o consulta nem altera.
3. Um item de dono específico mostra o responsável escolhido e restringe as movimentações ao dono.
4. A validade é persistida e pode ser removida; a interface destaca vencimento e estoque baixo.
5. Entrada aumenta o saldo; consumo/descarte dentro do saldo o reduz; saída acima do saldo é rejeitada.
6. Duas saídas concorrentes não podem aprovar em conjunto uma quantidade maior que o saldo.
7. Itens podem ser buscados e filtrados pelos critérios da RF06.
8. Usuário sem sessão ou sem participação ativa não acessa a despensa da residência.

## 8. Rastreabilidade

Esta especificação formaliza a versão registrada em [requisitos originais](../documentacao-de-origem/requisitos.md). A implementação, os testes e as limitações observadas estão em `../documentacao-de-origem/implementacao.md` e `../documentacao-de-origem/testes.md`.
