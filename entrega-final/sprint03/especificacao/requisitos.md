# Requisitos — Insights financeiros, segurança e testes

**Sprint:** 03
**Responsável:** Calebe Mesquita
**Método:** SDD em Markdown, sem framework OpenSpec
**Contexto:** residência ativa e conta autenticada

## 1. Objetivo

Dar aos moradores autorizados uma visão confiável das cotas de despesas da casa. Como frentes complementares, aplicar permissões residenciais efetivas, proteger a autenticação contra tentativas repetidas e ampliar a cobertura de regressão dos módulos existentes.

## 2. Escopo

1. Painel de Insights financeiros no módulo Financeiro.
2. Restrições de criação e edição de conteúdo residencial.
3. Bloqueio temporário por tentativas inválidas de login e limite de requisições.
4. Testes unitários, HTTP e de interface para as mudanças e áreas com cobertura insuficiente.
5. Carga local identificada como demonstração para visualizar os Insights.

Não fazem parte do painel registrar transferências, pagamentos parciais, confirmação bancária, histórico financeiro imutável ou estimativa de rateios ausentes.

## 3. Requisitos funcionais

### Insights financeiros

- **INS-RF01 — Acesso e navegação:** disponibilizar `/finance/insights` para participação ativa na residência; sem residência, apresentar estado vazio. IDs na URL não substituem autorização.
- **INS-RF02 — Período:** iniciar no mês atual de `America/Fortaleza` e oferecer período recente e intervalo personalizado. Datas inválidas, invertidas ou intervalos maiores que 120 meses devem ser rejeitados.
- **INS-RF03 — Filtros:** filtrar por participação da residência, subgrupo visível e situação da cota. A filtragem deve ser aplicada consistentemente aos blocos compatíveis.
- **INS-RF04 — Resumo:** apresentar valor devido, marcado como pago, em aberto, em atraso e percentual pago, sem somar atrasos duas vezes ao aberto.
- **INS-RF05 — Comparativo:** agregar valores por participação, incluindo participações encerradas com cotas no período e identificando seu estado.
- **INS-RF06 — Conta versus cota:** mostrar separadamente o valor integral de contas marcadas como quitadas e as cotas individuais. O pagador integral da conta não recebe artificialmente as cotas dos moradores.
- **INS-RF07 — Evolução mensal:** agrupar cotas pelo mês de vencimento e exibir valores devidos, pagos e em aberto conforme o estado atual.
- **INS-RF08 — Atrasos:** listar cotas pendentes vencidas, com despesa, morador, vencimento, valor e dias de atraso.
- **INS-RF09 — Despesas sem rateio:** informar quantidade e valor integral sem atribuí-los a moradores nem incluí-los nos totais de cotas.
- **INS-RF10 — Gráficos:** comparar percentual pago por morador e valor/quantidade de cotas atrasadas, respeitando filtros e apresentando valores legíveis sem depender apenas de cor.
- **INS-RF11 — Personalização:** permitir ocultar e restaurar blocos do painel; salvar as preferências neste navegador por usuário sem alterar filtros nem cálculos.
- **INS-RF12 — Estados:** diferenciar carregamento, erro recuperável, residência ausente, resultado vazio, ausência de cotas e dados parciais.
- **INS-RF13 — Demonstração local:** carregar dados aditivos e repetíveis identificados como demonstração. A carga não pode apagar ou sobrescrever registros existentes e deve recusar ambiente de produção.

### Segurança residencial e autenticação

- **SEC-RF01 — Política de edição:** quando não houver política residencial salva, usar `LIDERES` como padrão. Aplicar a permissão efetiva à criação e edição de avisos da casa e às operações da lista de compras.
- **SEC-RF02 — Resposta e interface:** a API e a interface devem refletir o acesso efetivo; a interface não substitui a validação no servidor.
- **SEC-RF03 — Tentativas de login:** após cinco senhas inválidas, bloquear a conta por 15 minutos. Login válido deve limpar o contador.
- **SEC-RF04 — Resposta durante bloqueio:** apresentar resposta genérica que não revele se a conta existe ou está bloqueada.
- **SEC-RF05 — Limite de requisições:** limitar o tráfego global a 120 requisições por IP por minuto, mantendo limite próprio mais restrito para autenticação quando configurado.

### Cobertura de regressão

- **TEST-RF01:** cobrir regras de autenticação e recuperação de senha, quartos, tarefas e trocas, despesas/Insights, pets e residências.
- **TEST-RF02:** cobrir contratos de API e estados relevantes da interface para evitar regressões nas áreas alteradas.

## 4. Requisitos não funcionais

- **RNF01 — Isolamento:** o servidor deriva o usuário da sessão e valida participação ativa, residência e visibilidade de subgrupo antes de agregar dados.
- **RNF02 — Precisão financeira:** cálculos usam valores monetários precisos; a resposta distingue cota de valor integral de conta.
- **RNF03 — Precisão temporal:** períodos e atrasos usam datas locais do negócio em `America/Fortaleza`, sem deslocamento por conversão UTC.
- **RNF04 — Acessibilidade e responsividade:** filtros funcionam por teclado; gráficos têm legenda/alternativa textual; telas estreitas mantêm o conteúdo utilizável.
- **RNF05 — Segurança do seed:** carga aditiva, transacional e identificada; execução proibida em produção.
- **RNF06 — Consistência da permissão:** todos os caminhos de escrita protegidos verificam a política no backend.

## 5. Critérios de aceitação

1. Um morador ativo vê somente dados da residência e subgrupos a que tem acesso.
2. Filtros atualizam os indicadores correspondentes; datas e IDs fora do escopo são rejeitados.
3. Cotistas, contas integrais e despesas sem rateio aparecem em grupos distintos, sem dupla contagem ou atribuição inventada.
4. O estado pago é apresentado como marcação do sistema, não como confirmação bancária.
5. Preferências de blocos persistem por usuário no mesmo navegador e podem ser restauradas.
6. Os estados vazio, parcial, carregando e erro são distintos e utilizáveis.
7. A política `LIDERES` vale na ausência de configuração e as operações sem permissão são bloqueadas também pela API.
8. Cinco falhas de senha acionam bloqueio temporário, login válido zera as falhas e a resposta não revela estado da conta.
9. Os testes cobrem as novas regras e os principais contratos das áreas relacionadas.

## 6. Base de rastreabilidade

Requisitos e implementação originais: `documentacao-de-origem/`. A versão OpenSpec histórica de Insights continua em `openspec02/spec/007-insights-financeiros/` na raiz do projeto; esta entrega usa a forma SDD não OpenSpec solicitada.
