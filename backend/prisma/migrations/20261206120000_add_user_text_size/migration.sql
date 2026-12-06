CREATE TYPE "tamanho_texto_enum" AS ENUM ('DEFAULT', 'LARGE', 'EXTRA_LARGE');

ALTER TABLE "usuario"
ADD COLUMN "tamanho_texto" "tamanho_texto_enum" NOT NULL DEFAULT 'DEFAULT';
