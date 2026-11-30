# Design técnico

## Diagnóstico do código enviado

- Backend NestJS: `tasks/dto/create-task.dto.ts`, `tasks/dto/update-task.dto.ts`, `tasks/tasks.service.ts`, `tasks/tasks.repository.ts`, `tasks/task-completion.ts`.
- Frontend Next/React: `features/tasks/components/TasksPage.tsx` contém o formulário atualmente utilizado e **implementa seu próprio** `TaskFormState`, `initialForm`, `taskToForm` e `toTaskInput`.
- Também existe `features/tasks/components/TaskModal.tsx` e `features/tasks/lib/tasks.utils.ts`, com estado/serialização similares. Conferir usos e manter consistentes para não deixar outro fluxo sem o novo campo.
- Contrato da API: `features/tasks/api/tasks.api.ts`.
- No backend, tanto a criação pessoal quanto a comunitária atribuem `data_fim: null` para recorrentes; a conclusão pessoal usa `getNextOccurrenceDate`, e a comunitária usa `planTaskCompletion`.

## Contrato

Adicionar:

- **Request create/update:** `recurrenceEndAt?: string | null` (ISO-8601 timestamp em UTC; `null` remove o limite).
- **Response Task:** `recurrenceEndAt: string | null`.

O controle HTML `type="date"` usa `YYYY-MM-DD` local. Ao serializar, transformar a data selecionada no **instante final desse dia no fuso local do navegador** (`23:59:59.999`), via `new Date(ano, mes-1, dia, 23, 59, 59, 999).toISOString()`; não usar `new Date('YYYY-MM-DD')`, que interpreta UTC. Ao carregar um valor da API, mostrar a data local correspondente com getters locais, não com corte da string ISO. O limite é inclusivo: uma próxima ocorrência com `dueAt <= recurrenceEndAt` pode nascer; se `dueAt > recurrenceEndAt`, não deve nascer. Isso preserva o horário da tarefa e funciona também na mudança de horário de verão do fuso escolhido no cliente.

**Atenção:** atualmente a API recebe `dueAt` como um instante absoluto (ISO). Não há no código fornecido um fuso persistido por tarefa. Portanto, este contrato congela o instante limite no momento da gravação. A conversão entre fuso de diferentes dispositivos poderá apresentar outro dia no formulário; documentar esse comportamento, ou, caso o produto exija datas invariáveis entre fusos, evoluir o contrato para armazenar também o identificador IANA do fuso. Não inferir timezone a partir do servidor.

## Backend

1. Adicionar `recurrenceEndAt` a `CreateTaskDto`/`UpdateTaskDto` com `@IsOptional()`, `@IsDateString()` e tipo `string | null`; validar semanticamente na camada service (decorator sozinho não verifica ordem das datas).
2. Aceitar `recurrenceEndAt` diferente de `null` somente com `repeats: true`; garantir `recurrenceEndAt >= dueAt` para o primeiro vencimento; usar o estado efetivo ao editar (mesclar valor existente com payload parcial). Retornar `400` com mensagem clara em caso inválido.
3. Na criação pessoal/comunitária, persistir `regra_recorrencia: { repeats, endAt: recurrenceEndAt ?? null }`; em `data_fim`, usar `dateOnly(new Date(recurrenceEndAt))` se houver limite, e `null` para repetição ilimitada. **Não usar `data_fim` como fonte para comparar instantes**, pois perde hora e fuso; preferir `regra_recorrencia.endAt`.
4. Em update, preservar o limite se `recurrenceEndAt` não foi enviado. Interpretar explicitamente `null` como limpar o limite; interpretar `repeats: false` como limpar o limite e manter a regra atual de definição não recorrente (`data_fim` relacionada ao vencimento). Se `dueAt` mudar, revalidar contra limite existente. Se frequência mudar sem nova data final, preservar limite. Atualizar regra e `data_fim` na mesma transação.
5. Nos dois mapeamentos de resposta (`mapTask` e o mapeamento de tarefas pessoais), expor `recurrenceEndAt` como ISO ou `null`.
6. No fluxo pessoal (`completePersonal`), obter `endAt` da regra e limitar `nextDueAt`: somente passar data ao repositório se `nextDueAt <= endAt` ou se não houver limite.
7. No fluxo comunitário (`planTaskCompletion`), adicionar `recurrenceEndAt` ao input e retornar `nextOccurrence: null` quando o próximo vencimento ultrapassar o limite. Alimentar esse input em `tasks.service.ts` sem afetar rodízio, lembretes e permissões. Regras antigas com `{ repeats: true }` seguem sem limite.
8. Não cancelar nem apagar ocorrências existentes ao introduzir ou modificar um limite: o corte atua **na criação de ocorrências futuras**. Se já houver ocorrência com prazo além do limite, a UI deve mantê-la visível, sem gerar outras; documentar essa decisão.

## Frontend

1. Incluir `recurrenceEndAt: string` (`YYYY-MM-DD` ou vazio) em todos os estados de formulário relevantes, helpers e tipos.
2. Em `TasksPage.tsx`, manter os campos `Data e horário` e `Repetição` lado a lado. Logo abaixo, quando `form.repeats`, mostrar input `type="date"`, rótulo `Repetir até (opcional)` e texto curto `Deixe em branco para repetir sem data final.` Usar o estilo `inputClass` e min baseado no dia de `form.dueAt`.
3. Ao escolher `Não repetir`, ocultar o input e serializar `recurrenceEndAt: null`. Pode preservar o valor no estado enquanto o modal está aberto, mas nunca submetê-lo como limite ativo se a repetição estiver desligada.
4. Validar antes do envio que a data final não anteceda a data inicial, inclusive após alteração de `dueAt`; indicar erro próximo ao campo sem depender somente de `min` do HTML. Usar instantes para a regra final de comparação, não strings arbitrárias.
5. Tratar edição com preenchimento do valor existente, limpeza explícita (enviar `null`) e restauração correta ao reabrir o modal. Na criação, iniciar vazio.
6. Se `TaskModal.tsx` for usado em algum fluxo, aplicar a mesma UI e lógica; atualizar `features/tasks/lib/tasks.utils.ts` em conjunto. Evitar divergência entre os dois formulários.
7. Em tipos de API, adicionar campo de resposta e entrada. Não modificar o comportamento de tags, visibilidade, cor, responsável, lembrete ou periodicidade.

## Exemplos

- Primeiro vencimento: `2026-11-29T22:00:00.000Z`; repetição diária; `recurrenceEndAt: 2026-12-01T02:59:59.999Z` (fim de 30/11 em UTC−3): pode gerar ocorrência em 30/11 às 19:00 locais, mas não em 01/12.
- Sem `recurrenceEndAt`: gera como hoje.
- Atualização `{ recurrenceEndAt: null }`: volta a ser ilimitada se `repeats` continuar verdadeiro.
- Atualização `{ repeats: false }`: remove o limite, sem alterar a primeira ocorrência.

## Observações de implementação

Os arquivos ZIP são recortes de `backend/` e `web/` e **não incluem necessariamente o schema/migrations nem o diretório OpenSpec original**. Como `data_fim` e `regra_recorrencia` aparecem no código, a proposta não prevê migração. Confirmar `schema.prisma` real e os scripts OpenSpec do repositório antes de rodar a implementação. O entregável é uma _change_ de especificação, não alterações no código-fonte.
