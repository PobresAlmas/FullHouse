# Tasks

## 1. Persistência e API

- [x] 1.1 Adicionar no Prisma um marcador booleano de espécie personalizada com default compatível e migration de backfill que preserve o texto existente; verificar SQL e geração do cliente Prisma.
- [x] 1.2 Propagar o marcador em DTOs de criação/atualização, serviço, repositório e resposta sem quebrar requisições antigas; cobrir validação de tipo, trim, tamanho, create e update com testes backend.
- [x] 1.3 Atualizar testes de repositório e API/E2E para confirmar persistência, consulta e manutenção dos registros antigos; executar os testes backend do módulo de Pets.

## 2. Formulário e exibição de Pets

- [x] 2.1 Adicionar Coelho e separar escolha predefinida, opção Outro e valor personalizado no formulário; exibir o campo condicional antes de Raça com label, placeholder, acessibilidade e validação inline; testar visibilidade, teclado, espaços e obrigatoriedade.
- [x] 2.2 Integrar create/edit para enviar espécie normalizada e marcador correto, preencher valores personalizados ao editar e limpar o marcador ao trocar para espécie predefinida; testar as duas transições e impedir envio de texto custom quando outra opção estiver escolhida.
- [x] 2.3 Verificar que detalhes e listagens exibem a espécie sem codificação e cobrir Coelho, espécies customizadas, edição e compatibilidade com pets antigos nos testes da página.

## 3. Verificação integrada

- [ ] 3.1 Executar testes focados de frontend e backend, validar migration/backfill em banco de teste disponível e confirmar a preservação de pets já cadastrados.
- [x] 3.2 Executar lint, TypeScript e build pelos scripts existentes; registrar resultados e corrigir regressões introduzidas pela mudança.
