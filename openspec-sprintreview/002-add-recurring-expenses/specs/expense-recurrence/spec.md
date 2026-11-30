# expense-recurrence

## ADDED Requirements

### Requirement: Configuração opcional

O sistema SHALL permitir criar despesas pessoais e da casa com frequência semanal, mensal ou anual e data final opcional, preservando o cadastro avulso como padrão.

#### Scenario: Despesa avulsa

- **WHEN** o usuário salva sem repetição
- **THEN** uma única despesa é criada pelo fluxo existente, sem série

#### Scenario: Conta mensal indefinida

- **WHEN** o usuário escolhe Mensalmente e deixa o final vazio
- **THEN** a primeira despesa e a série são persistidas atomicamente, sem limite final

#### Scenario: Data final inválida

- **WHEN** a data final é anterior ao primeiro vencimento, inexistente ou malformada
- **THEN** a interface impede envio e a API rejeita uma chamada direta com 400, sem persistir dados

#### Scenario: Limpar repetição

- **WHEN** o usuário volta a Não repetir antes de salvar
- **THEN** o final é limpo e nenhuma configuração de série é enviada

### Requirement: Calendário de recorrência

O sistema SHALL calcular datas civis a partir do vencimento inicial e frequência, com final inclusivo, sem depender de pagamento anterior.

#### Scenario: Dia 31

- **WHEN** uma série mensal iniciada em 31/01/2027 alcança fevereiro e março
- **THEN** os vencimentos são 28/02/2027 e 31/03/2027

#### Scenario: Ano bissexto

- **WHEN** uma série anual inicia em 29/02/2028
- **THEN** em 2029 vence em 28/02 e em 2032 volta a 29/02

#### Scenario: Término inclusivo

- **WHEN** a série mensal inicia em 10/01 e termina em 10/03 do mesmo ano
- **THEN** gera janeiro, fevereiro e março e nunca abril

#### Scenario: Pagamento atrasado

- **WHEN** uma ocorrência continua pendente na virada do mês
- **THEN** a próxima é gerada normalmente, sem quitar a anterior

### Requirement: Geração persistente e idempotente

O sistema SHALL materializar ocorrências até o fim do mês civil corrente por worker persistente, recuperar atrasos e impedir duplicação com transação e chave única.

#### Scenario: Virada de mês

- **WHEN** chega o mês de um próximo vencimento
- **THEN** o worker cria a ocorrência em sua próxima execução, sem gerar meses posteriores

#### Scenario: Reinício e concorrência

- **WHEN** o servidor fica indisponível por vários meses ou duas réplicas processam a mesma série
- **THEN** todas as ocorrências elegíveis são recuperadas em lotes, exatamente uma por chave, com cursor consistente

#### Scenario: Falha parcial

- **WHEN** falha a criação do rateio ou o avanço do cursor
- **THEN** a transação inteira é revertida e a tentativa posterior pode recuperar a ocorrência

#### Scenario: Exclusão isolada

- **WHEN** uma ocorrência é excluída pelo fluxo atual
- **THEN** sua chave permanece reservada e o worker não a recria, mas a série continua

### Requirement: Independência financeira

O sistema SHALL tratar cada ocorrência como despesa real independente, sem copiar quitação, comprovantes ou lembretes.

#### Scenario: Primeira despesa paga

- **WHEN** a primeira ocorrência é registrada como paga com comprovante
- **THEN** as seguintes nascem pendentes, sem data/pagador, comprovante ou lembrete

#### Scenario: Rateio igualitário

- **WHEN** muda a composição ativa da casa ou subgrupo
- **THEN** novas ocorrências usam membros ativos e rateio existente, sem alterar rateios anteriores

#### Scenario: Rateio personalizado inválido

- **WHEN** participantes ou valores configurados deixam de atender à validação existente
- **THEN** a série fica bloqueada sem lançar despesa parcial, informa necessidade de correção a gestor autorizado e outras séries continuam

#### Scenario: Despesa pessoal

- **WHEN** uma série pessoal gera ocorrência
- **THEN** a despesa pertence somente ao proprietário, sem casa, subgrupo ou rateio

### Requirement: Gestão de série e autorização

O sistema SHALL distinguir edição/exclusão de ocorrência e gestão de série, preservando histórico e permissões existentes.

#### Scenario: Alterar valor futuro

- **WHEN** um gestor autorizado altera o valor da série
- **THEN** apenas ocorrências ainda não criadas usam o novo valor e as antigas não mudam

#### Scenario: Encerrar

- **WHEN** o gestor confirma encerramento
- **THEN** nenhuma nova ocorrência é criada, todas as existentes ficam intactas e repetir a chamada não gera efeito extra

#### Scenario: Alterar limite

- **WHEN** o gestor altera ou remove final de série não encerrada manualmente
- **THEN** o worker considera o novo limite sem duplicar, excluir ou modificar ocorrências existentes

#### Scenario: Acesso indevido

- **WHEN** outro usuário sem permissão tenta gerir série pessoal ou de outra casa
- **THEN** o servidor rejeita sem revelar dados privados nem alterar estado

#### Scenario: Perda de autorização

- **WHEN** o criador perde acesso à casa
- **THEN** a geração fica bloqueada até gestor autorizado assumir explicitamente a responsabilidade ou encerrar

### Requirement: Compatibilidade com despesas existentes

O sistema SHALL manter contratos antigos e cálculos financeiros sobre ocorrências reais, sem contabilizar a série como despesa.

#### Scenario: Migração de dados existentes

- **WHEN** a migração é aplicada a despesas anteriores
- **THEN** nenhuma muda de valor, status, data, escopo, rateio, comprovante ou lembrete e todas permanecem avulsas

#### Scenario: Relatórios e filtros

- **WHEN** uma série possui três ocorrências materializadas
- **THEN** listas, calendário, insights e PDF consideram cada ocorrência uma vez, conforme filtros existentes, sem incluir o template

#### Scenario: Cliente anterior

- **WHEN** um cliente envia os payloads anteriores sem recurrence
- **THEN** criação, edição, exclusão e pagamento continuam com a semântica original
