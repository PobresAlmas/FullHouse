# Código — Sprint 02

Snapshot do merge `baf136f`. Inclui as duas capacidades da sprint e suas dependências diretas:

- `backend/src/pantry/` e `web/`: CRUD de categorias persistidas e integração à despensa.
- `backend/src/shopping-list/` e `web/`: API e tela da lista compartilhada.
- `backend/src/residences/`: provisionamento das categorias padrão e regras residenciais usadas pelas capacidades.
- `backend/prisma/`: schema e migrações pertinentes.
- `backend/test/`: unitários, HTTP e integração PostgreSQL; `web/`: testes de tela e clientes HTTP.

As pastas se sobrepõem em arquivos de integração porque as categorias estendem a despensa já existente. Este recorte não inclui os módulos comuns necessários para executar o projeto isoladamente.
