# Spec Delta

## Purpose

Permite que moradores gerenciem em uma página própria os anúncios de quartos da residência ativa, preservando as regras existentes de autorização, privacidade e negociação.

## ADDED Requirements

### Requirement: Acesso à gestão de anúncios da residência
O sistema SHALL oferecer uma página privada de gestão de anúncios acessível pela navegação principal no item “Anúncios”, posicionado imediatamente abaixo de “Reuniões” e acima de “Configurações”. A página SHALL usar a residência ativa do usuário e mostrar título “Anúncios de quartos” e subtítulo “Gerencie os quartos anunciados nesta residência.”.

#### Scenario: Abrir anúncios pela navegação principal
- **WHEN** um morador seleciona “Anúncios” na sidebar
- **THEN** o sistema abre a página independente de gestão dos anúncios da residência ativa

#### Scenario: Residência não disponível
- **WHEN** a residência ativa está carregando, não existe ou falha ao carregar
- **THEN** a página informa o estado correspondente e não apresenta anúncios de outra residência nem dados fictícios

### Requirement: Listar e filtrar anúncios reais
A página SHALL listar anúncios retornados para a residência ativa em cards responsivos, exibindo imagem existente ou placeholder, status existente, título, cidade e bairro conforme a privacidade, preço mensal em reais, tipo de quarto, anunciante e ações autorizadas. SHALL oferecer filtros “Todos”, “Ativos”, “Fechados” e “Meus anúncios”, aplicados aos status `ABERTO`/`FECHADO` e ao vínculo de autoria fornecido pelo backend, e SHALL indicar visualmente o filtro selecionado. SHALL apresentar quantidade de interessados somente quando fornecida e permitida. Estados de carregamento, lista vazia, filtro sem resultados, erro de consulta e atualização manual SHALL ser comunicados ao usuário.

#### Scenario: Filtrar anúncios abertos, fechados e próprios
- **WHEN** o usuário seleciona “Ativos”, “Fechados” ou “Meus anúncios”
- **THEN** a lista mostra somente os anúncios reais que correspondem ao status ou à autoria da resposta da residência

#### Scenario: Privacidade e contagem de interesses
- **WHEN** um anúncio é apresentado a um morador que não é seu anunciante
- **THEN** endereço e contato respeitam as preferências públicas e a contagem de interessados não é exposta

#### Scenario: Sem anúncios correspondentes
- **WHEN** a consulta não retorna anúncios ou o filtro selecionado não encontra correspondências
- **THEN** a página mostra uma mensagem de estado vazio apropriada sem inventar anúncios ou contagens

### Requirement: Gerenciar anúncios com autorização existente
A página SHALL disponibilizar publicação somente quando autorizada e SHALL permitir ver, editar e consultar interessados somente de acordo com as permissões já fornecidas pelo backend. A criação e edição SHALL preservar campos, validações, preferências de exposição e upload de fotos existentes. A exclusão SHALL exigir confirmação explícita, impedir repetição durante o processamento, atualizar a lista após sucesso e exibir erro sem remover o item quando falhar. A autorização efetiva SHALL permanecer no backend.

#### Scenario: Criar ou editar anúncio autorizado
- **WHEN** um usuário autorizado abre a criação ou edição de anúncio
- **THEN** o formulário existente permite salvar todos os campos suportados e fotos, com feedback de progresso e erro, e a lista reflete o resultado

#### Scenario: Ações limitadas ao anunciante
- **WHEN** o backend indica que o usuário não pode gerenciar um anúncio
- **THEN** o sistema não oferece edição, consulta de interessados ou exclusão desse anúncio

#### Scenario: Cancelar exclusão
- **WHEN** o usuário abre a confirmação de exclusão e a cancela
- **THEN** o anúncio permanece inalterado

#### Scenario: Confirmar exclusão
- **WHEN** o usuário confirma explicitamente a exclusão de um anúncio autorizado
- **THEN** o sistema executa a operação existente, apresenta sucesso ou erro e atualiza a lista somente após sucesso

### Requirement: Separar anúncios da gestão de moradores
Configurações → Moradores SHALL continuar permitindo consultar e gerenciar moradores, convites e permissões sem a seção nem o botão de gestão de anúncios. Links internos para anúncios e interessados SHALL apontar para a nova página, preservando o destino quando tecnicamente possível.

#### Scenario: Gerenciar moradores nas configurações
- **WHEN** o usuário abre Configurações → Moradores
- **THEN** as funções de moradores, convites e permissões continuam disponíveis e a seção de anúncios e seu botão de publicação não aparecem

#### Scenario: Abrir interesse de uma notificação existente
- **WHEN** o usuário segue um link interno de notificação para um anúncio
- **THEN** o sistema direciona à página própria e abre o anúncio ou seus interessados quando o usuário tem autorização, caso contrário informa que o conteúdo não está disponível para gestão

#### Scenario: Usar a página em telas menores
- **WHEN** a página é exibida em tablet ou celular
- **THEN** cards, filtros, ações e formulários permanecem legíveis e acessíveis sem overflow horizontal, usando uma coluna de cards em celular
