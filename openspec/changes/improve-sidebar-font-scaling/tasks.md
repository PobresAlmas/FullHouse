# Tasks

## 1. Escala tipográfica da sidebar

- [x] 1.1 Definir tokens centralizados para base mobile (11,5px) e desktop (16px), derivados uma única vez do nível global Padrão/Grande/Muito grande; verificar os valores computados em cada nível e confirmar que a tipografia fora da sidebar não mudou.
- [x] 1.2 Aplicar os tokens aos rótulos de navegação, identificação do aplicativo/residência e botão Sair, removendo classes de fonte que dupliquem a escala; verificar a hierarquia visual e que os ícones mantêm tamanho atual.
- [ ] 1.3 Ajustar espaçamentos, altura ou fluxo responsivo somente se necessário para evitar cortes e sobreposições; verificar layout mobile e desktop nos três níveis e nos temas claro/escuro.
- [ ] 1.4 Atualizar testes da AppSidebar para cobrir tokens/fatores 1, 1,125 e 1,25, classes sem dupla escala, navegação e identidade visual; executar a suíte focada e confirmar atualização imediata e persistência via integração existente do provider.

## 2. Verificação integrada

- [x] 2.1 Executar testes relevantes da sidebar e do tamanho de texto, lint, verificação TypeScript e build quando disponíveis; registrar resultados e corrigir regressões desta mudança.
