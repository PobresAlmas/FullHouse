# Guia da suíte E2E com Cypress

## Ambiente e isolamento

O comando da raiz `pnpm run test:e2e:headless` usa o `compose-e2e.yml`, com banco próprio `fullhouse_e2e` em `127.0.0.1:5434` e Silo próprio em `127.0.0.1:9002`. A API e o Next.js de teste usam `localhost:3100` e `localhost:3101`, sem disputar as portas da aplicação de desenvolvimento (`3000`/`3001`). O volume `fullhouse_e2e_*` é exclusivo dos testes. A execução não apaga nem reseta volume ou registros.

O seed continua bloqueando URLs remotas. A exceção E2E exige simultaneamente `E2E_TEST_DATABASE=1`, host local, porta `5434` e nome de banco `fullhouse_e2e`. Não execute scripts de seed manualmente com outras URLs.

## Pré-requisitos

- Node.js 22, pnpm 12.6.0, Docker com Compose e Bash (`setsid`, `curl`).
- `web/cypress.env.json` copiado de `web/cypress.env.json.example`, preenchendo `E2E_EMAIL`/`E2E_PASSWORD` e a conta de membro de teste. O arquivo real é ignorado pelo Git e seu conteúdo não deve ser registrado em logs.
- `backend/e2e.env` é a configuração versionada, fixa e exclusiva da aplicação E2E; não aponte seu `DATABASE_URL` para outro banco.

## Comandos

Execute na raiz do repositório:

| Comando                      | Resultado                                                                              |
| ---------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm run test:e2e:smoke`    | Fluxos críticos de autenticação/login.                                                 |
| `pnpm run test:e2e:headless` | Executa todos os specs sem interface.                                                  |
| `pnpm run test:e2e`          | Alias headless.                                                                        |
| `pnpm run test:e2e:open`     | Inicia os serviços isolados e abre o Cypress; ao fechar, encerra os processos API/web. |

O PostgreSQL e o Silo E2E permanecem ativos para reutilizar o volume e evitar resets destrutivos. Não rode `docker compose down -v` no projeto E2E sem intenção explícita de apagar seu banco local de testes.

Para usar diretamente `pnpm --dir web exec cypress open`, inicie um frontend/API que apontem para o banco E2E e configure `CYPRESS_BASE_URL`. Não use a configuração direta contra o banco de desenvolvimento para executar testes mutáveis.

## Dados, sessão e testes

- `backend/prisma-e2e.config.ts` fixa migrations no banco isolado; `backend/prisma/seed-e2e.mjs` valida as duas contas e só então semeia o banco E2E.
- O backend E2E compila com `backend/tsconfig.e2e.json` em `backend/dist-e2e`, sem compartilhar saídas com o backend de desenvolvimento.
- `web/cypress.env.json` contém apenas credenciais locais e não deve ser versionado nem colado em logs.
- `cy.loginAs("owner")` e `cy.loginAs("member")` reutilizam sessão validada com `/backend/auth/me`; o fluxo de login pela UI permanece coberto.
- Em Windows com `ELECTRON_RUN_AS_NODE` configurado globalmente, o runner remove essa variável apenas do subprocesso Cypress para iniciar o Electron.
- Os testes devem criar dados com identificadores exclusivos e verificar efeitos na interface/API. Dados estáticos seed podem ser lidos, não usados como dependências mutáveis.
- Cenários simulados por `cy.intercept()` devem ser nomeados/documentados como simulados, sem substituir o backend real nos fluxos normais.
- Seletores estáveis usam atributos `data-cy`; testes semeados usam condições de UI/API em vez de tempos fixos.

## Rodar um módulo ou spec

Passe os argumentos do Cypress ao comando raiz:

```bash
pnpm run test:e2e:headless -- --spec "cypress/e2e/auth/*.cy.ts"
```

Os testes Cypress são typechecked separadamente com `pnpm --dir web run test:e2e:typecheck`.

## CI e diagnósticos

O workflow `.github/workflows/ci.yml` roda o Cypress em instância descartável no runner, usando somente credenciais CI e containers do projeto E2E. Em falha, screenshots, vídeos e logs são publicados como artefato.

Logs locais ficam em `.fullhouse/e2e/`; screenshots e vídeos em `web/cypress/`, diretórios ignorados pelo Git. Se um serviço falhar ao subir, confira esses logs e confirme que as portas 5434, 9002, 9003, 3100 e 3101 estão livres.
