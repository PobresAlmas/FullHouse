# Proposal

## Why

O gerenciamento dos anúncios da residência está embutido em Configurações → Moradores, embora seja uma atividade própria e já tenha API, formulário e componentes dedicados. Uma página acessível pela navegação principal torna a gestão mais fácil de encontrar e mantém o gerenciamento de moradores focado em membros e permissões.

## What Changes

- Adicionar uma página independente em `/listings` para consultar e gerenciar anúncios da residência ativa, com filtros por status e anunciante.
- Posicionar o item **Anúncios** entre **Reuniões** e **Configurações**, preservando a navegação e o estilo existentes.
- Reutilizar criação, edição, detalhes, interessados, exclusão confirmada, estados de interface e autorização já existentes; não criar API ou status novos sem necessidade comprovada.
- Remover o botão e a seção de anúncios de Configurações → Moradores, preservando as funções de moradores e atualizando links de notificações para a nova página.
- Aplicar grade responsiva, incluindo dois cards por linha em telas desktop e um em celulares, conforme a identidade visual existente.

## Capabilities

### New Capabilities

- `house-room-listing-management`: Gerenciamento dos anúncios de quartos de uma residência em página própria.

### Modified Capabilities

- None.

## Impact

- Frontend: sidebar e rotas privadas em `web/app/(private)`, navegação de notificações, `SettingsPage` e componentes/API existentes em `web/features/rooms`.
- Backend: endpoints existentes em `/rooms/listings` e `/rooms/negotiations`; a mudança não prevê novos endpoints ou alteração de regras de autorização.
- Testes de navegação, listagem, filtros, permissões, privacidade, ações dos anúncios e preservação da área de moradores.
- A solicitação menciona uma imagem de referência, mas o anexo disponível contém somente o texto do pedido. O design será orientado pela descrição e pelo design system atual até que a imagem esteja disponível.
