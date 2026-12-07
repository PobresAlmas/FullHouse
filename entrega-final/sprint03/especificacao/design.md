# Design — Sprint 03

## 1. Organização da solução

Manter a aplicação em camadas: páginas e componentes Next.js chamam o cliente HTTP; controllers NestJS validam a entrada; serviços aplicam autorização e regras de negócio; repositórios Prisma consultam e gravam dados. O usuário autenticado e a residência selecionada são a fonte de autorização, nunca os IDs isolados enviados pelo navegador.

## 2. Insights financeiros

### Backend

- Expor `GET /expenses/homes/:homeId/insights`.
- Validar intervalo, situação, participação e subgrupo com DTO dedicado.
- No serviço, conferir participação ativa e visibilidade antes de consultar o agregado.
- No repositório, limitar a consulta à residência, ao período e às despesas não canceladas; manter as regras de visibilidade já usadas pelo Financeiro.
- Agregar as cotas por participação e mês de vencimento. Separar o valor integral de contas quitadas, e separar despesas sem rateio.
- Tratar cota paga como estado atual. Não calcular fluxo de caixa histórico com `pago_em`, pois a marcação atual pode ser desfeita.

### Frontend

- Abrir Insights em rota própria, com acesso pelo Financeiro e navegação lateral.
- Encaminhar período, participação, subgrupo e situação no cliente da API.
- Compor filtros, cartões, comparativos, evolução, atrasos e avisos de rateio ausente no painel.
- Salvar somente as preferências de visibilidade no armazenamento local, com chave versionada e separada pelo usuário autenticado.
- Em falha de armazenamento local, preservar o uso do painel durante a sessão.

### Cálculos

- Aberto inclui todas as cotas não pagas; atraso é subconjunto das cotas abertas com vencimento anterior ao dia atual de Fortaleza.
- Percentual pago é valor marcado pago dividido pelo valor devido; com denominador zero, apresentar traço.
- Despesas sem rateio não entram em somas por morador.
- O gráfico de percentual usa todas as situações para manter o denominador total; o gráfico de atraso respeita o filtro de situação.

## 3. Autorização residencial

Centralizar a verificação na política efetiva da residência. Na falta de configuração, aplicar `LIDERES`. Serviços de avisos e lista de compras consultam essa decisão no servidor; componentes de interface apenas refletem as permissões retornadas.

## 4. Autenticação e limite de tráfego

Persistir contador de falhas e instante de desbloqueio no usuário. Incrementar falhas após senha inválida, limpar em autenticação válida e recusar tentativas durante o bloqueio com resposta não enumerável. Registrar o guard global de limite no módulo da aplicação e testar sua composição com as rotas de autenticação.

## 5. Demonstração e testes

Manter dados demonstrativos em carga local idempotente e claramente identificada; não criá-los pela interface nem executá-los em produção. Cobrir cálculos/autorização no backend, contrato HTTP e cliente web com testes isolados. Os recortes de teste ficam junto ao código em `../codigo/`.

## 6. Limites

O painel não confirma pagamentos em bancos externos, não estima rateios e não registra transferências. Testes de serviço HTTP com mocks não substituem verificação de integração PostgreSQL nem revisão manual completa de acessibilidade e responsividade.
