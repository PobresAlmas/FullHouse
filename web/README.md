# Interface Web FullHouse

Aplicação Next.js que consome a API do FullHouse. A interface usa React, TypeScript, Tailwind CSS e Vitest.

A interface corresponde à apresentação da arquitetura cliente-servidor em camadas. As figuras e responsabilidades estão no [guia de arquitetura](../docs/architecture/README.md).

## Desenvolvimento local

Suba a API e os serviços locais conforme o [README principal](../README.md). Em seguida, execute dentro da pasta `web`:

```bash
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev --port 3001
```

Acesse [http://localhost:3001](http://localhost:3001). `API_URL` aponta para a API do lado do servidor Next.js e, por padrão, usa `http://localhost:3000`. As chamadas HTTP e os streams autenticados passam pelo caminho `/backend`, mantendo a sessão por cookie no mesmo domínio.

Em produção, configure `API_URL` com o endereço do backend acessível pelo servidor Next.js antes de compilar e iniciar o frontend. Pode ser o endereço interno da rede de deploy; use HTTPS se apontar para um endereço público. A compilação falha se essa variável estiver ausente, evitando que o proxy aponte acidentalmente para `localhost`.

No backend, configure `FRONTEND_ORIGIN` com a origem HTTPS exata do site e `MINIO_ENDPOINT` com o endereço usado pelo servidor para enviar arquivos ao storage. Configure também `MINIO_PUBLIC_URL_PREFIX` para a URL pública de leitura de objetos (por exemplo, `https://images.example.com`) ou `MINIO_PUBLIC_ENDPOINT` para o host público do MinIO/S3. Em produção, a API não inicia sem uma dessas URLs para evitar salvar imagens com links locais que os usuários não conseguem abrir. Para serviços S3 compatíveis que não aceitam política de bucket, configure `MINIO_MANAGE_PUBLIC_POLICY=false` e conceda leitura pública pelo painel do provedor ou pela política do bucket.

## Verificações

```bash
pnpm test --run
pnpm lint
pnpm build
```

As páginas ficam em `app/`; os componentes e integrações são organizados em `features/` e `components/`.
