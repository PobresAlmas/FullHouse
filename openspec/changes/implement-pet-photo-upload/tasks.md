# Tasks

## 1. Upload seguro no backend

- [x] 1.1 Estender o `StorageService` existente para publicar imagens no prefixo `pet-photos/` e remover somente objetos do prefixo validado; testar comandos S3, URL pública e recusa de URLs externas.
- [x] 1.2 Adicionar upload e remoção autenticados por residência/pet, validar JPEG/PNG/WebP até 5 MiB antes do armazenamento e preservar a referência atual em falhas; cobrir validação, serviço e repositório.
- [x] 1.3 Integrar `StorageModule` a Pets e cobrir respostas de API, falta de permissão e pet de outra residência nos testes E2E.

## 2. Formulário e experiência de imagem

- [x] 2.1 Criar o campo visual compacto de foto do pet com placeholder, seleção, prévia, ações de alteração/remoção e validação de tipo/tamanho; testar preview, formatos válidos/inválidos, limite e acessibilidade por teclado.
- [x] 2.2 Integrar o campo à criação e edição sem exigir URL, enviar upload/remoção após salvar os dados e manter a foto salva se falhar; testar cadastro com/sem foto, substituição, remoção e falhas.
- [x] 2.3 Verificar foto e placeholder em listagem/detalhes e edição sem permissão de alteração; cobrir exibição da referência e ausência dos controles em testes da página.

## 3. Verificação integrada

- [x] 3.1 Executar os testes focados de Pets e Storage no backend e da página/controle de fotos no frontend; confirmar isolamento residencial e regressões.
- [x] 3.2 Executar lint, TypeScript e builds pelos scripts existentes e registrar resultados; confirmar que não há migration Prisma nem dependência nova.
