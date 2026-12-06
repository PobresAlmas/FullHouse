# Tasks

## 1. Persistência e API de preferência pessoal

- [x] 1.1 Adicionar `homeTaskPeriod` ao modelo Prisma de usuário com default `DAY` e migration aditiva; verificar que migration aplica e que usuários existentes leem `DAY`.
- [x] 1.2 Criar DTO com validação estrita de `DAY`, `WEEK` e `MONTH` e métodos no repositório/serviço de usuários; verificar rejeição de valor inválido e isolamento entre usuários nos testes de serviço.
- [x] 1.3 Expor GET/PATCH autenticados em `/users/me/home-task-period`, usando identidade de `CurrentUser` e sem aceitar userId do corpo; verificar autenticação, default, persistência e payloads nos testes do controller/API.
- [x] 1.4 Adicionar cliente tipado para consulta e atualização da preferência pessoal; verificar chamadas e tratamento de respostas/erros com testes do cliente.

## 2. Períodos e seleção no card da Home

- [x] 2.1 Estender utilitários de métricas para obter limites civis de dia, semana segunda-domingo e mês no fuso da aplicação; verificar fronteiras de semana entre meses e meses de 28, 29, 30, 31 dias e virada de ano em testes unitários.
- [x] 2.2 Integrar a preferência carregada e persistida ao card de tarefas da Home, com título dinâmico, seletor compacto, estados de carregamento/vazio e rollback com feedback em falha; verificar cenários DAY/WEEK/MONTH e erro nos testes de Home.
- [x] 2.3 Confirmar nos testes da Home que tarefas atrasadas seguem independentes e filtros/contextos de Casa e Pessoal não ampliam o acesso nem alteram outros cards.

## 3. Preferências Gerais e integração

- [x] 3.1 Adicionar o card “Personalização da Home” em Preferências > Geral, acessível também a usuários sem residência, usando o cliente/estado compartilhado e sem substituir a seleção durante carregamento; verificar rótulos, opções e gravação em testes de Configurações.
- [x] 3.2 Verificar sincronização após alternar o período na Home e em Configurações, persistência após carregar novamente e tratamento de falha/rollback em testes de integração ou componentes.
- [x] 3.3 Executar testes relevantes dos módulos users, home e settings e verificar TypeScript/lint/build conforme os scripts existentes, corrigindo regressões desta mudança.



