# Padrões de projeto e suas implementações

Documento de apoio ao diagrama de classes integral. Apresenta decisões, responsabilidades e trechos de código que mostram como os padrões aparecem no backend e no frontend do FullHouse.

Data: 4 de dezembro de 2026

## Escopo e classificação

Este documento relaciona os padrões representados no diagrama às implementações existentes no repositório. Os trechos são excertos fiéis ao código, reduzidos quando necessário para destacar a estrutura relevante; os caminhos indicam a implementação completa.

O diagrama integral combina o modelo de domínio anterior com estruturas técnicas. Nem todo elemento técnico é uma entidade persistida: `RecurrenceStrategy` e `ExpenseInsightsBuilder`, por exemplo, participam de decisões de implementação sem representar dados de domínio.

- **Strategy** — `backend/src/tasks/task-completion.ts`: seleciona um algoritmo conforme a periodicidade.
- **Builder** — `backend/src/expenses/expense-insights.builder.ts`: compõe os dados agregados dos insights financeiros.
- **Observer** — `backend/src/chat/chat.service.ts` e `chat.controller.ts`: publica mensagens em streams RxJS para clientes SSE.
- **Adapter** — `backend/src/prisma/prisma.service.ts`: configura a integração do Prisma com o driver PostgreSQL via adapter.
- **Facade-like** — `web/services/api.ts`: centraliza a configuração HTTP, mas não representa uma Facade GoF formal.

**Precisão da classificação:** os quatro primeiros itens têm estruturas de colaboração identificáveis no código. O cliente Axios centraliza a URL, credenciais e tratamento comum de erros, mas não coordena um subsistema complexo. Por isso, este documento o chama de “Facade-like”, sem afirmar aderência estrita ao padrão GoF Facade.

## Strategy: recorrência de tarefas

**Situação: implementado.**

Cada periodicidade recorrente calcula uma próxima data de uma maneira própria. Concentrar todos os cálculos numa sequência de condições aumenta o acoplamento e torna mais arriscado acrescentar ou ajustar uma frequência.

Uma interface comum define `nextOccurrence`; estratégias concretas encapsulam os cálculos diário, semanal, quinzenal e mensal. Um mapa associa cada periodicidade suportada à estratégia e a função de domínio seleciona a implementação.

Arquivo: `backend/src/tasks/task-completion.ts`.

Contrato e exemplos de estratégias:

```ts
interface RecurrenceStrategy {
    nextOccurrence(dueAt: Date): Date;
}

class DailyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        nextDueAt.setUTCDate(nextDueAt.getUTCDate() + 1);
        return nextDueAt;
    }
}

class WeeklyRecurrenceStrategy implements RecurrenceStrategy {
    nextOccurrence(dueAt: Date) {
        const nextDueAt = new Date(dueAt);
        nextDueAt.setUTCDate(nextDueAt.getUTCDate() + 7);
        return nextDueAt;
    }
}

// BiweeklyRecurrenceStrategy soma 14 dias.
// MonthlyRecurrenceStrategy avança o mês e limita o dia ao último dia válido.
```

Seleção e uso da estratégia:

```ts
const recurrenceStrategies: Record<RecurrencePeriodicity, RecurrenceStrategy> = {
    DIARIA: new DailyRecurrenceStrategy(),
    SEMANAL: new WeeklyRecurrenceStrategy(),
    QUINZENAL: new BiweeklyRecurrenceStrategy(),
    MENSAL: new MonthlyRecurrenceStrategy(),
};

export function getNextOccurrenceDate(dueAt: Date, periodicity: TaskPeriodicity) {
    if (periodicity === "PERSONALIZADA") {
        throw new Error("A frequência personalizada não pode ser recorrente.");
    }
    const strategy = recurrenceStrategies[periodicity as RecurrencePeriodicity];
    if (!strategy) throw new Error(`Frequência de recorrência não suportada: ${periodicity}.`);
    return strategy.nextOccurrence(dueAt);
}
```

A seleção fica separada do algoritmo de cada frequência. A periodicidade `PERSONALIZADA` permanece explicitamente fora do conjunto de estratégias e gera erro, preservando a regra atual. O fluxo de conclusão é planejado por `planTaskCompletion`; `TasksService` usa esse plano para continuar o processamento persistente da conclusão.

Integração: `backend/src/tasks/tasks.service.ts`.

## Builder: insights de despesas

**Situação: implementado.**

O endpoint de insights combina rateios, contas pagas diretamente, totais por participante, agregações mensais e parcelas vencidas. Essa montagem envolve várias etapas e não deve misturar validação de acesso, consulta ao banco e composição da resposta em um único método de serviço.

`ExpensesService.getHomeInsights` continua responsável por validar acesso e filtros, buscar os dados e definir a data de referência. `ExpenseInsightsBuilder` recebe esses dados, organiza os cálculos privados e `build()` produz o objeto de resposta.

Arquivo: `backend/src/expenses/expense-insights.builder.ts`.

Composição do resultado:

```ts
export class ExpenseInsightsBuilder {
    private dueAmount = 0n;
    private paidAmount = 0n;
    private pendingAmount = 0n;
    private overdueAmount = 0n;
    private readonly members = new Map<string, MemberTotals>();
    private readonly monthly: Map<string, MonthlyTotals>;
    private readonly overdueAllocations: OverdueAllocation[] = [];

    build() {
        const allocations = this.selectAllocations();
        this.aggregateAllocations(allocations);
        const unallocatedExpenses = this.expenses.filter(
            (expense) => expense.rateio_despesa.length === 0
        );
        const wholeBills = this.aggregateWholeBills();
        this.sortOverdueAllocations();

        return {
            period: this.buildPeriod(),
            summary: this.buildSummary(unallocatedExpenses),
            members: this.buildMembers(),
            wholeBillsPaidByMember: this.buildWholeBills(wholeBills),
            monthly: this.buildMonthly(),
            overdueAllocations: this.buildOverdueAllocations(),
        };
    }
}
```

Uso no serviço (`backend/src/expenses/expenses.service.ts`):

```ts
const expenses = await this.repository.findInsightsExpenses(
    homeId,
    userId,
    query.from,
    query.to,
    query.subgroupId
);
const today = currentBusinessDate();
return new ExpenseInsightsBuilder(expenses, query, today).build();
```

O serviço orquestra autorização, validação e consulta; o Builder reúne a transformação dos dados em etapas menores. `build()` é uma forma direta do padrão, sem uma API fluente de passos configuráveis. O formato da resposta continua sendo o objeto produzido pelo código atual.

## Observer: mensagens de chat

**Situação: implementado com RxJS.**

Uma mensagem enviada deve chegar aos clientes que mantêm uma conexão SSE com a conversa. O emissor não precisa conhecer individualmente os assinantes.

`ChatService` mantém um `Subject<ChatMessage>` por conversa. Ao enviar uma mensagem, publica o objeto no Subject. `stream` expõe um `Observable` para assinantes; o controller adapta esse fluxo para eventos SSE e verifica se o membro ainda tem acesso.

Arquivo principal: `backend/src/chat/chat.service.ts`.

Publicação e inscrição:

```ts
private readonly streams = new Map<string, Subject<ChatMessage>>();

// Em send(), depois de persistir a mensagem:
this.streams.get(conversation.id)?.next(this.mapMessage(message));

// Em stream(), cria ou reutiliza o Subject da conversa:
let subject = this.streams.get(conversation.id);
if (!subject || subject.closed) {
    subject = new Subject<ChatMessage>();
    this.streams.set(conversation.id, subject);
}
return {
    memberId: membership.memberId,
    messages$: new Observable<ChatMessage>((subscriber) => {
        const subscription = subject.subscribe(subscriber);
        return () => {
            subscription.unsubscribe();
            if (subject.observers.length === 0) this.streams.delete(conversation.id);
        };
    }),
};
```

Entrega SSE e encerramento da assinatura (`backend/src/chat/chat.controller.ts`):

```ts
const liveMessages = messages$
    .pipe(
        mergeMap(async (data) => {
            const active = await this.chat.isActiveMember(residenceId, memberId);
            if (!active) {
                revoked.next();
                return null;
            }
            return { id: data.id, type: "message", data } satisfies ChatSseEvent;
        }),
        filter((event): event is ChatSseEvent => event !== null),
        takeUntil(revoked)
    )
    .subscribe(subscriber);
return () => {
    membershipCheck.unsubscribe();
    liveMessages.unsubscribe();
    revoked.complete();
};
```

**Ciclo de vida observado:** o teardown do Observable remove a assinatura e apaga do mapa o Subject quando não há observadores. O Subject de mensagens da conversa não recebe `complete()` nesse trecho; o Subject `revoked`, criado por conexão SSE, é completado no teardown. Essa distinção documenta a semântica atual sem propor alteração de comportamento.

## Adapter: Prisma e PostgreSQL

**Situação: integração com adapter externo.**

O Prisma precisa conversar com o driver PostgreSQL usando a interface de adapter suportada pelo client gerado. O detalhe de construção fica na infraestrutura de persistência, em vez de se espalhar pelos serviços de domínio.

`PrismaService` estende o `PrismaClient` gerado e fornece um `PrismaPg` construído com a connection string. O adapter da biblioteca `@prisma/adapter-pg` adapta o driver PostgreSQL ao mecanismo do Prisma. O serviço encapsula essa configuração para os módulos que injetam Prisma.

Arquivo: `backend/src/prisma/prisma.service.ts`.

```ts
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

export class PrismaService extends PrismaClient {
    constructor() {
        const adapter = new PrismaPg({
            connectionString: process.env.DATABASE_URL,
        });

        super({ adapter });
    }
}
```

Os serviços usam a API do PrismaClient enquanto a seleção e configuração do adapter permanecem centralizadas. `PrismaPg` é fornecido por dependência externa; não é implementado no projeto.

## Cliente HTTP centralizado: papel de fachada

**Situação: fachada simples / wrapper centralizado.**

As chamadas da aplicação web compartilham a URL base, o envio de credenciais e o tratamento padrão de erros de resposta. `web/services/api.ts` exporta uma instância Axios já configurada e instala um interceptor que padroniza a rejeição com mensagem e status.

Arquivo: `web/services/api.ts`.

```ts
export const api = axios.create({
    baseURL: "/backend",
    withCredentials: true,
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const message = error.response?.data?.message ?? "Ocorreu um erro inesperado.";
        return Promise.reject({ message, status: error.response?.status });
    }
);
```

**Precisão da classificação:** a instância centraliza e simplifica o acesso HTTP, o que lhe dá um papel de fachada na arquitetura. Em sentido GoF estrito, Facade costuma oferecer uma interface unificada sobre um subsistema de várias classes. Este módulo configura e exporta um cliente Axios; “Facade-like” é mais preciso que “Facade GoF formal”.

## Resumo

- **Strategy:** `RecurrenceStrategy` e quatro estratégias concretas calculam a data seguinte conforme a periodicidade.
- **Builder:** `ExpenseInsightsBuilder`, usado por `ExpensesService`, agrega despesas e compõe insights em etapas.
- **Observer:** `ChatService`, `Subject`, `Observable` e `ChatController` publicam mensagens e as entregam aos assinantes SSE.
- **Adapter:** `PrismaService`, `PrismaClient` e `PrismaPg` configuram o acesso do Prisma ao driver PostgreSQL adaptado.
- **Facade-like:** a instância `api` centraliza defaults HTTP e tratamento comum de erro, sem ser uma Facade GoF formal.

O diagrama de classes correspondente está em `docs/class-diagram/diagrama_classes_fullhouse.mmd`. Ele preserva o modelo de domínio anterior e acrescenta as estruturas técnicas dos padrões e seus pontos de integração.
