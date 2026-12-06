# Proposal

## Why

O cadastro de pets oferece espécies fixas e a opção “Outro”, mas não permite descrever qual é a espécie escolhida. Incluir Coelho e armazenar com clareza espécies personalizadas melhora cadastro e edição sem perder a compatibilidade dos pets existentes.

## What Changes

- Adicionar Coelho às opções predefinidas sem alterar as demais.
- Ao escolher Outro, mostrar um campo obrigatório para especificar a espécie, validar texto não vazio após trim e enviar o nome normalizado.
- Permitir que edição reconheça e preencha valores personalizados e alterne entre espécie personalizada e predefinida.
- Persistir explicitamente se o valor foi informado como espécie personalizada, mantendo o nome em texto para exibição nas listas e detalhes.
- Adicionar validação do novo indicador no backend e migration aditiva com valor padrão compatível e classificação dos registros antigos.

## Capabilities

### New Capabilities
- `pet-species-selection`: seleção de espécies predefinidas e cadastro, edição e exibição de espécies personalizadas em pets de residências.

### Modified Capabilities

## Impact

- Frontend: `web/app/(private)/pets/page.tsx`, tipos e chamadas em `web/features/pets/api/pets.api.ts`, testes de página e API.
- Backend: DTOs de pets, serviço, repositório, resposta, testes e schema Prisma.
- Banco: migration aditiva para distinguir valores personalizados; não muda nem apaga o texto de espécie existente.
- Endpoints e permissões permanecem os mesmos. O módulo atual opera com pets vinculados a residências; não foi encontrado um fluxo de pets pessoais separado.
