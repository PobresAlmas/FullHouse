# Tasks

## 1. Controles da preferência

- [x] 1.1 Refatorar o controle compartilhado para seleção única em estilo radio com foco visível, navegação por teclado e layout responsivo; atualizar testes do controle e confirmar estados selecionado/desmarcado sem overflow em viewport estreita.
- [x] 1.2 Ajustar o cartão “Personalização da Home” ao padrão visual da referência, removendo descrições e ícones por opção; atualizar testes de Preferências e confirmar posição, rótulos e sincronização/persistência existentes.

## 2. Linhas de tarefas da Home

- [x] 2.1 Identificar e reutilizar os serviços de conclusão e sinais de permissão existentes para tarefas pessoais e da casa; confirmar por testes que usuários inelegíveis não recebem ação de concluir.
- [x] 2.2 Substituir o ícone decorativo por checkbox compacto com estados pendente, concluído, foco, carregamento e desabilitado; manter título, contador, período, responsável, chevron e link; testar clique sem navegação e prevenção de submissão duplicada.
- [x] 2.3 Tratar conclusão com atualização da tarefa retornada, falha com restauração/feedback acessível e regras existentes de recorrência/rodízio; cobrir estados de sucesso e erro nos testes da Home.

## 3. Verificação integrada

- [x] 3.1 Executar testes focados da Home, controle de período e Preferências; confirmar seleção persistida e sincronizada após alternar entre as telas.
- [x] 3.2 Executar lint, verificação TypeScript e build pelos scripts existentes em `web/package.json`; registrar os resultados e corrigir regressões introduzidas pela mudança.
