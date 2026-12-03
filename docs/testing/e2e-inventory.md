# Inventário funcional para E2E

## Escopo e arquitetura observados

- Frontend Next.js App Router em `web/app`, com componentes e clientes HTTP organizados por domínio em `web/features`.
- API NestJS em `backend/src`; PostgreSQL via Prisma, cookie de sessão `httpOnly`, e armazenamento S3 compatível para fotos/comprovantes.
- O frontend chama `/backend/*`; o rewrite do Next encaminha para a origem `API_URL`.
- A aplicação local usa API `localhost:3000`, interface `localhost:3001`, PostgreSQL `localhost:5433` e Silo `localhost:9000`.
- A execução E2E automatizada usa PostgreSQL isolado `localhost:5434`, Silo `localhost:9002`, API `localhost:3100` e interface `localhost:3101`.

## Rotas de interface

| Tipo    | Rota                       | Comportamento/domínio                                                                   |
| ------- | -------------------------- | --------------------------------------------------------------------------------------- |
| Pública | `/login`                   | Autenticar por e-mail e senha; opção de lembrar sessão; destino de retorno validado.    |
| Pública | `/register`                | Criar conta e iniciar fluxo de verificação de e-mail.                                   |
| Pública | `/verify-email`            | Validar código de verificação/recuperação.                                              |
| Pública | `/forgot-password`         | Solicitar recuperação de senha.                                                         |
| Pública | `/create-new-password`     | Definir nova senha com código.                                                          |
| Pública | `/password-success`        | Confirmação e retorno ao login após recuperação.                                        |
| Pública | `/upload-photo`            | Enviar foto de perfil no fluxo de cadastro.                                             |
| Privada | `/`                        | Painel pessoal/residencial, tarefas, avisos, contas, resumo e membros.                  |
| Privada | `/tasks`                   | Tarefas pessoais e da residência, filtros, recorrência, conclusão, reabertura e trocas. |
| Privada | `/finance`                 | Despesas, rateios, pagamentos, subgrupos, comprovantes, recorrências e lembretes.       |
| Privada | `/finance/insights`        | Indicadores e gráficos financeiros.                                                     |
| Privada | `/pantry`                  | Categorias, itens e movimentações de estoque.                                           |
| Privada | `/shopping-list`           | Listas residencial e pessoal, estado de compra e edição.                                |
| Privada | `/pets`                    | Cadastro e manutenção de pets e registros de cuidado.                                   |
| Privada | `/chat`                    | Conversa da residência, envio e leitura de mensagens.                                   |
| Privada | `/rules`                   | Regras da casa e propostas/votação quando aplicável.                                    |
| Privada | `/meetings`                | Criação, resposta, reagendamento e cancelamento de reuniões.                            |
| Privada | `/rooms`                   | Busca e gestão de anúncios de quartos, interesses e negociações.                        |
| Privada | `/rooms/negotiations/[id]` | Mensagens e convites de uma negociação.                                                 |
| Privada | `/profile`                 | Perfil do usuário e dados pessoais.                                                     |
| Privada | `/settings`                | Preferências, permissões e gestão de membros da residência.                             |

Foram identificadas 21 páginas/rotas de interface, incluindo uma rota dinâmica. Os layouts públicos e privados são separados; o layout privado exige sessão válida.

## Domínios e capacidades observados na API

| Domínio                | Capacidades/endpoints observados                                                                                  | Regras e notas                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Autenticação           | login, logout, usuário atual, cadastro, recuperação e redefinição de senha                                        | Cookie JWT `httpOnly`; limitação de tentativas de login e throttling.                 |
| Usuários/perfil        | consulta e atualização do próprio perfil, avatar                                                                  | Upload usa armazenamento S3 compatível.                                               |
| Residências            | criar, listar, renomear, preferências, política de edição, acesso de membros e remoção                            | Participação ativa necessária; gestão administrativa restrita.                        |
| Tarefas                | residencial e pessoal; CRUD, conclusão/reabertura, recorrência, lembretes, trocas                                 | Política da residência, responsável, visibilidade e estados condicionam ações.        |
| Despesas               | CRUD, parcelas/rateio, estado individual de pagamento, subgrupos, lembretes, recorrência, comprovantes e insights | Ações variam por morador, gerente e estado da despesa.                                |
| Despensa               | categorias, itens, consulta e movimentações de estoque                                                            | Alguns cadastros/edições dependem de permissão residencial.                           |
| Lista de compras       | operações residenciais e pessoais, estado e remoção                                                               | Isolamento entre escopos e residência.                                                |
| Pets                   | CRUD de pets e CRUD de registros de cuidado                                                                       | Escopo residencial e participação ativa.                                              |
| Chat                   | consulta de mensagens, envio, leitura e fluxo de eventos                                                          | Restrito a membros da residência.                                                     |
| Regras da casa         | consulta, criação, edição e remoção; propostas associadas                                                         | Regras de votação e permissões precisam ser cobertas conforme fluxo da UI.            |
| Reuniões               | consulta, criação, resposta, reagendamento, cancelamento e remoção                                                | Participantes e estado controlam transições.                                          |
| Anúncios de quartos    | busca pública/autenticada, gestão, fotos, interesses e mensagens                                                  | Visibilidade pública opcional; interesses e convites são restritos aos participantes. |
| Negociações de quartos | mensagens, convites e aceite/recusa                                                                               | Convite aceito cria participação e fecha anúncio conforme as regras existentes.       |
| Painel e avisos        | dados pessoais/residenciais e CRUD de avisos                                                                      | Dados agregados de tarefas, despesas e membros.                                       |
| Notificações           | listagem e marcação como lida                                                                                     | Preferências de notificação configuráveis.                                            |
| E-mail/recuperação     | integração externa de envio                                                                                       | Requer serviço externo; respostas excepcionais devem ser simuladas nos testes.        |
| Armazenamento          | upload e URL pública de arquivos                                                                                  | Dependência S3/Silo; serviço isolado no compose E2E.                                  |

## Perfis e autorização observados

Perfis de participação no schema: `LIDER`, `ADMINISTRADOR` e `MORADOR`. A política de criação/edição da residência pode ser `LIDERES` ou `TODOS`, com exceção por membro. A API também distingue autenticação obrigatória, opcional e pública. Os dados seed oferecem líder e moradores; não foi encontrada uma conta seed com papel `ADMINISTRADOR`, portanto os cenários desse perfil continuam pendentes.

## Lacunas da auditoria

Este inventário foi derivado das rotas, controllers, DTOs, serviços e seeds inspecionados. A revisão de cada formulário/modal e de cada regra de cada domínio ainda está em andamento. A matriz mantém esses cenários como pendentes; não se declara cobertura funcional completa.
