# Proposal

## Why

A navegação lateral permanece visualmente pequena mesmo com a preferência global em “Muito grande”, enquanto outros textos já acompanham a escala de acessibilidade. Aumentar o tamanho-base da sidebar e mantê-la integrada às três opções melhora a leitura sem alterar o restante da interface.

## What Changes

- Definir uma escala tipográfica centralizada para os textos da sidebar, com o tamanho padrão próximo ao tamanho atualmente observado em “Muito grande”.
- Aplicar a progressão global de 112,5% em “Grande” e 125% em “Muito grande”, evitando multiplicar a escala global duas vezes.
- Ajustar, quando necessário, o espaço da navegação para acomodar rótulos, identificação da residência e ação Sair em telas pequenas e grandes.
- Preservar navegação, ordem, ícones, temas, estados visuais e a preferência global já persistida e compartilhada.

## Capabilities

### New Capabilities
- `sidebar-font-scaling`: escala acessível da tipografia da sidebar principal, responsiva à preferência global de tamanho de texto.

### Modified Capabilities

## Impact

- Componente: `web/components/layout/AppSidebar.tsx`.
- Estilos e escala global: `web/app/globals.css` e `web/providers/TextSizeProvider.tsx` (somente integração da sidebar, sem mudar valores globais).
- Testes existentes da sidebar e do provider de tamanho de texto; sem mudanças em API, banco de dados, dependências ou opções de preferência.
