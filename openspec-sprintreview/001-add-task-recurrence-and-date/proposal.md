# Proposta: adicionar data limite à repetição de tarefas

## Problema

Na tela de criação/edição de tarefas do FullHouse, é possível escolher uma frequência de repetição, mas não determinar quando ela termina. Atualmente, as definições recorrentes recebem `data_fim: null`, e a conclusão de uma ocorrência cria a próxima indefinidamente.

## Objetivo

Permitir informar uma **data final opcional** para a repetição, respeitada na criação, edição, visualização e geração da próxima ocorrência de tarefas pessoais e da casa.

## Escopo

- Exibir campo `Repetir até` (data, sem horário), apenas quando `Repetição` não for `Não repetir`.
- Aceitar repetição sem data final, preservando o comportamento anterior.
- Impedir fim anterior ao dia da primeira ocorrência.
- Salvar, carregar e atualizar o limite nos fluxos frontend/backend.
- Não gerar uma ocorrência cujo vencimento ultrapasse o último dia permitido.
- Cobrir testes de tarefas pessoais, comunitárias, atribuição fixa e rodízio.

## Fora do escopo

- Alterar frequências existentes, introduzir repetição por quantidade de ocorrências ou editar somente uma ocorrência.
- Criar agendador periódico independente da conclusão.
- Redesenhar o modal ou mudar regras de permissão existentes.

## Compatibilidade

Tarefas recorrentes existentes sem limite continuam indefinidamente. O campo da API é opcional e não exige nova coluna: usar `regra_recorrencia` e o campo `data_fim` já utilizado no repositório. Não confundir o encerramento da série com o prazo de uma ocorrência.

## Critérios de aceitação

A especificação funcional fica em `specs/task-recurrence/spec.md`, o desenho técnico em `design.md` e os passos verificáveis em `tasks.md`.
