# Tasks

## 1. Página e navegação

- [x] 1.1 Criar a rota privada `/listings`, resolver a residência ativa e representar carregamento, ausência de residência e falha; verificar com testes da rota que nenhum anúncio de outra residência ou dado fictício aparece.
- [x] 1.2 Adicionar “Anúncios” com ícone `BedDouble` na posição requerida, mapear `/listings` no AppShell e preservar os estilos/estados da sidebar; atualizar testes para exibir o item, verificar sua posição e navegar para a rota.

## 2. Listagem e filtros

- [x] 2.1 Reaproveitar o carregamento da lista da residência e os cards existentes na página independente, com “Anúncios de quartos”, subtítulo, atualização manual, dois cards no desktop e adaptação responsiva; testar listagem real, atualização, carregamento, erro, vazio e ausência de resultados.
- [x] 2.2 Implementar filtros “Todos”, “Ativos”, “Fechados” e “Meus anúncios” usando status e autoria existentes e destacar a seleção; testar os quatro filtros, inclusive combinações com lista vazia.
- [x] 2.3 Verificar apresentação de foto/placeholder, localização, preço em reais, tipo, anunciante e contagem permitida, com privacidade de endereço/contato; adicionar testes de privacidade, permissões, isolamento da residência e upload/exibição de fotos.

## 3. Ações dos anúncios

- [x] 3.1 Reutilizar o formulário de publicação na nova página, mantendo campos, validações, permissões, upload e feedback; testar abertura, publicação, restrição de permissão e progresso/erro de upload.
- [x] 3.2 Reutilizar a edição do anúncio existente com seus dados e fotos; testar abertura, atualização e tratamento de imagens e erros.
- [x] 3.3 Reutilizar a visualização detalhada e a interface de interessados, preservando privacidade, autorização, resposta a interesses e acesso à conversa; testar os detalhes e o gerenciamento autorizado/não autorizado de interessados.
- [x] 3.4 Preservar a confirmação explícita de exclusão, cancelamento, exclusão confirmada, bloqueio durante processamento e feedback; testar que cancelar mantém o anúncio e que a lista só é atualizada após sucesso.

## 4. Remoção da seção antiga e compatibilidade

- [x] 4.1 Remover apenas a seção e o botão de anúncios e estados associados de Configurações → Moradores; atualizar os testes para confirmar que listagem, convites, permissões e administração dos moradores continuam funcionando.
- [x] 4.2 Atualizar links de notificações para `/listings?listingId=...` e redirecionar URLs antigas de gestão para o novo destino preservando o anúncio; testar o deep link autorizado e o caso sem autorização.

## 5. Verificação integrada

- [x] 5.1 Executar testes relevantes de sidebar, rota, gestão, permissões, privacidade, residência, upload, notificações, moradores e responsividade; corrigir regressões introduzidas e registrar os resultados reais.
- [x] 5.2 Executar lint, TypeScript e build disponíveis no frontend, corrigir falhas introduzidas e registrar os resultados; confirmar que nenhum endpoint ou schema Prisma precisou ser criado ou alterado.
