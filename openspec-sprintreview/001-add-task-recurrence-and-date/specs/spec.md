# Task recurrence — delta specification

## ADDED Requirements

### Requirement: Limite opcional de término da recorrência

O sistema SHALL permitir que uma tarefa recorrente, pessoal ou da casa, tenha um limite inclusivo de término, representado por `recurrenceEndAt` como instante ISO-8601, ou `null` para repetição sem limite.

#### Scenario: Criar repetição com limite

- **WHEN** um usuário define vencimento, uma frequência suportada e a data final de repetição no formulário
- **THEN** o frontend converte o último dia informado em seu instante final local e envia `recurrenceEndAt`
- **AND** o backend valida e persiste o limite
- **AND** a resposta inclui esse limite.

#### Scenario: Criar repetição ilimitada

- **WHEN** o usuário habilita repetição e deixa a data limite vazia
- **THEN** a tarefa é salva com `recurrenceEndAt: null`
- **AND** as próximas ocorrências continuam seguindo a frequência sem limite temporal adicional.

#### Scenario: Ocultar campo para tarefa não recorrente

- **WHEN** o usuário seleciona `Não repetir`
- **THEN** o campo `Repetir até (opcional)` não aparece
- **AND** o payload não ativa um limite de recorrência
- **AND** uma edição que desativa a repetição remove o limite anterior.

### Requirement: Validação do limite

O sistema SHALL rejeitar limites anteriores ao primeiro vencimento e entradas com datas inválidas, tanto no cliente quanto no servidor.

#### Scenario: Limite anterior ao primeiro vencimento

- **WHEN** `recurrenceEndAt` precede `dueAt`
- **THEN** o formulário mostra um erro junto ao campo
- **AND** a API retorna HTTP 400 se o cliente tentar enviar esse payload.

#### Scenario: Atualização parcial altera o vencimento

- **WHEN** um `PATCH` move `dueAt` para depois do `recurrenceEndAt` salvo, sem reenviar o limite
- **THEN** a API retorna HTTP 400, preservando os dados anteriores.

#### Scenario: Limite informado sem repetição

- **WHEN** a criação ou edição tenta manter limite não nulo em tarefa não recorrente
- **THEN** a API retorna HTTP 400, salvo se o próprio payload desativa a repetição, caso em que o limite anterior é limpo.

### Requirement: Não gerar ocorrências depois do limite

O sistema SHALL comparar o vencimento da próxima ocorrência com `recurrenceEndAt` antes de criá-la, sem impedir a conclusão da ocorrência atual.

#### Scenario: Próxima ocorrência dentro do limite

- **WHEN** uma tarefa recorrente é concluída e a próxima ocorrência vence antes ou exatamente no instante limite
- **THEN** o sistema cria a próxima ocorrência normalmente, preservando as regras atuais de responsável, rodízio e lembrete.

#### Scenario: Próxima ocorrência além do limite

- **WHEN** a conclusão gera uma data de próxima ocorrência posterior ao limite
- **THEN** a ocorrência atual é concluída
- **AND** nenhuma nova ocorrência nem novo lembrete são criados.

#### Scenario: Série legada sem limite

- **WHEN** `regra_recorrencia` contém apenas `repeats: true`
- **THEN** a tarefa é interpretada como ilimitada e continua funcionando como antes.

### Requirement: Edição e leitura consistentes

O sistema SHALL devolver a data final de repetição no contrato de leitura e permitir sua manutenção ou limpeza sem perda de outros atributos da tarefa.

#### Scenario: Reabrir tarefa para edição

- **WHEN** o usuário edita uma tarefa recorrente com limite
- **THEN** o campo é preenchido com a data correspondente ao limite salvo
- **AND** salvar sem alterações preserva o limite.

#### Scenario: Limpar limite existente

- **WHEN** o usuário remove a data do campo e salva mantendo a repetição
- **THEN** a requisição envia `recurrenceEndAt: null`
- **AND** a série passa a ser ilimitada.

#### Scenario: Não afetar demais campos

- **WHEN** uma tarefa tem seu limite incluído ou alterado
- **THEN** título, tags, escopo, visibilidade, cor, atribuição, lembretes e periodicidade permanecem conforme as regras existentes.
