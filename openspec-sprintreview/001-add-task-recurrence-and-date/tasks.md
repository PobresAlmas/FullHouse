# Plano de implementação

## 1. Contrato e validação

- [ ] 1.1 Incluir `recurrenceEndAt?: string | null` em `tasks/dto/create-task.dto.ts` e `tasks/dto/update-task.dto.ts`.
- [ ] 1.2 Implementar validações de combinação `repeats`/`periodicity`/`dueAt`/`recurrenceEndAt` nos métodos pessoais e comunitários de `tasks.service.ts`.
- [ ] 1.3 Distinguir ausência de campo (preservar), valor `null` (limpar) e `repeats: false` (desativar e limpar).
- [ ] 1.4 Acrescentar testes para criação, edição, `PATCH` parcial, datas inválidas e retrocompatibilidade em `tasks/dto/tasks-validation.spec.ts` e testes de serviço pertinentes.

## 2. Persistência e serialização backend

- [ ] 2.1 Atualizar `recurrenceRule()` em `tasks/tasks.repository.ts` para incluir `endAt` quando aplicável.
- [ ] 2.2 Ajustar `createPersonal`, `updatePersonal`, `create` e `update` para persistir o limite em `regra_recorrencia` e sincronizar `data_fim` com o valor efetivo.
- [ ] 2.3 Garantir que edições de `dueAt`, frequência e repetição não apaguem inadvertidamente limite omitido.
- [ ] 2.4 Incluir `recurrenceEndAt` nos mapeamentos de resposta pessoais e comunitários de `tasks/tasks.service.ts`.
- [ ] 2.5 Criar/estender testes do repositório e de mapeamento de respostas.

## 3. Geração de próxima ocorrência

- [ ] 3.1 Expandir `planTaskCompletion()` em `tasks/task-completion.ts` para comparar `nextDueAt` e `recurrenceEndAt`.
- [ ] 3.2 Fazer `completePersonal()` aplicar o mesmo limite, mantendo a conclusão da tarefa corrente.
- [ ] 3.3 Passar o limite salvo para o planejamento de conclusão comunitária em `tasks.service.ts`.
- [ ] 3.4 Testar periodicidades `DIARIA`, `SEMANAL`, `QUINZENAL` e `MENSAL`, incluindo viradas de mês e ano e limite inclusivo.
- [ ] 3.5 Testar `FIXA` e `RODIZIO`, garantindo ausência de novos lembretes/instâncias depois do corte.

## 4. Interface web

- [ ] 4.1 Atualizar `features/tasks/api/tasks.api.ts` (`Task`, `TaskInput`).
- [ ] 4.2 Adicionar o estado do limite, inicialização e conversão em `features/tasks/components/TasksPage.tsx`.
- [ ] 4.3 Renderizar `Repetir até (opcional)` abaixo de `Data e horário`/`Repetição` apenas quando recorrente, usando `type="date"` e `inputClass`.
- [ ] 4.4 Exibir mensagem de ajuda, mínimo visual e validação próxima ao input.
- [ ] 4.5 Garantir carga em edição, limpeza explícita e conversão correta para o fim de dia local.
- [ ] 4.6 Sincronizar `features/tasks/components/TaskModal.tsx` e `features/tasks/lib/tasks.utils.ts` se usados no projeto.
- [ ] 4.7 Atualizar testes de `TasksPage`, `TaskModal`, utilitários e chamadas de API; testar também repetição desativada.

## 5. Verificação

- [ ] 5.1 Criar uma tarefa da casa com repetição diária e encerramento em dois dias; concluir as ocorrências até o limite e conferir que a seguinte não nasce.
- [ ] 5.2 Repetir o cenário com tarefa pessoal e com rodízio.
- [ ] 5.3 Editar uma série limitada, limpar o limite, atualizar a frequência e verificar que a série não se perde.
- [ ] 5.4 Confirmar que uma série antiga sem `endAt` mantém comportamento ilimitado.
- [ ] 5.5 Executar testes, lint e typecheck de cada aplicação usando os scripts reais do projeto.
- [ ] 5.6 Validar a change com o OpenSpec instalado no repositório (por exemplo `openspec validate add-task-recurrence-end-date --strict`, se a versão suportar essa opção).
