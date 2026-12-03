# Relatório da suíte E2E

## Estado

Entrega parcial. O escopo solicitado prevê validar todos os módulos e regras do produto; a suíte atual cobre apenas os fluxos listados abaixo. As pendências da matriz impedem declarar cobertura completa.

## Auditoria e inventário

- 21 rotas de interface identificadas, incluindo `/rooms/negotiations/[id]`.
- 3 perfis identificados no modelo (`LIDER`, `ADMINISTRADOR`, `MORADOR`); contas E2E preparadas para líder e morador.
- 17 domínios inventariados entre frontend e API.
- A matriz contém 44 cenários de referência: 13 linhas de cobertura aprovadas e 31 pendentes.

## Cobertura Cypress

- 11 testes executáveis em 7 arquivos; 11 aprovados, 0 reprovados, 0 bloqueados, 0 ignorados. Esses testes cobrem 13 linhas da matriz porque alguns verificam mais de um comportamento relacionado.
- Suíte headless completa aprovada em duas execuções consecutivas no ambiente isolado: 48 s e 44 s de Cypress.
- Os fluxos de tarefa residencial e lista de compras criam pela interface, recarregam, validam o estado persistido e removem somente os registros criados pelos próprios testes.
- Tratamento simulado de HTTP 500, viewport móvel e autorização de interface/backend executados com sucesso.
- Typecheck e lint dos specs Cypress: aprovados após as últimas alterações.
- Cobertura de rotas exercitada: `/login`, `/`, `/tasks` (3 de 21 rotas inventariadas).
- Cobertura de perfis: líder e morador (2 de 3); `ADMINISTRADOR` ainda não tem fixture nem cenário.
- Testes existentes: backend Vitest 558/558 aprovados; integração PostgreSQL 14/14 aprovados; frontend Vitest 340/340 aprovados.
- Lint backend e frontend: aprovados. Builds backend e frontend: aprovados. Typecheck Cypress: aprovado.
- O primeiro lint do frontend e Vitest identificaram uma edição incompleta já presente em `FormTextField.test.tsx`; a referência da variável do formulário foi reparada, e os 340 testes passaram na repetição.

## Infraestrutura e decisões

- PostgreSQL E2E separado na porta 5434 e Silo separado na porta 9002; serviços e volumes não compartilham os recursos locais de desenvolvimento.
- API e Next de E2E nas portas 3100 e 3101; Next usa diretório de build `.next-e2e` para coexistir com o servidor local.
- Migrations aplicadas no banco E2E: 25. O seed é idempotente e não apaga registros; o runner remove seletivamente apenas a tarefa criada pelo cenário de tarefa.
- CI ganhou job isolado com banco, seed, typecheck, execução Cypress e upload de evidências em falha.
- No Windows, o Cypress não iniciava porque `ELECTRON_RUN_AS_NODE` estava definido no ambiente. O runner remove essa variável apenas do processo Cypress.
- No Cypress, a carga de navegação excedia o limite de 20 requisições do controller de autenticação. O limite maior é aplicado somente quando `E2E_TEST_DATABASE=1`; a configuração normal continua em 20.

## Pendências

- Implementar jornadas funcionais para despesas, despensa, compras pessoais/edição/exclusão, pets, chat, regras, reuniões, quartos, perfil, configurações, avisos e notificações.
- Cobrir cadastro, verificação de e-mail, recuperação/redefinição de senha, uploads e fluxos de falha associados.
- Criar fixture/cenários de administrador, políticas de edição, isolamento entre residências e testes de todas as regras de autorização.
- Avaliar rotas dinâmicas, 404, navegação móvel autenticada, erros 4xx/5xx e persistência entre logout/login.
- Workflow GitHub Actions foi configurado, mas não foi executado dentro desta sessão; sua validação depende de um push/PR.
- A suíte foi repetida duas vezes; estabilidade de longo prazo em outros ambientes ainda precisa ser observada.
- Concluir auditoria tela a tela para os domínios que permanecem pendentes.

## Arquivos e dependências

- Cypress já estava instalado como dependência; nenhuma dependência adicional foi necessária nesta implementação.
- Mudanças abrangem runner, infraestrutura, configuração, specs Cypress, seletores, proteção de seed, limite E2E de throttling, CI e documentação em `docs/testing`.
