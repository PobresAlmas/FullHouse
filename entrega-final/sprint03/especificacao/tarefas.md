# Tarefas de implementação — Sprint 03

Os estados abaixo refletem o código, a documentação e os resultados registrados para a sprint. A revisão final abrangente permaneceu pendente nos documentos de origem.

## Insights financeiros

- [x] Definir fontes, regras de cálculo, limites temporais e distinção entre conta e cota.
- [x] Criar DTO e validação dos filtros de período, morador, subgrupo e situação.
- [x] Implementar agregação autorizada no serviço e repositório.
- [x] Expor o endpoint de Insights com resposta tipada.
- [x] Criar cliente web e rota dedicada; integrar navegação e retorno ao Financeiro.
- [x] Implementar filtros, estados, resumo, comparativos, evolução, atrasos e despesas sem rateio.
- [x] Implementar gráficos com valores textuais e controles de teclado.
- [x] Persistir preferências de visualização por usuário no navegador.
- [x] Adicionar carga local de dados de demonstração.

## Segurança

- [x] Aplicar a política residencial efetiva, com padrão `LIDERES`, à edição de avisos e lista de compras.
- [x] Implementar bloqueio de login após falhas, liberação por tempo e limpeza após login válido.
- [x] Adicionar limite global de requisições e testes relacionados.
- [x] Cobrir auth, quartos, tarefas, despesas, pets, residências e interfaces selecionadas.

## Verificação

- [x] Registrar testes de serviço/repositório, HTTP e cliente web para Insights.
- [x] Registrar resultados de lint/formatação para os arquivos alterados conforme os documentos da sprint.
- [ ] Fazer uma revisão final completa dos critérios de acesso, datas, cálculos e estados e registrar divergências.
- [ ] Concluir validação manual integral em telas estreitas e com tecnologias assistivas.
