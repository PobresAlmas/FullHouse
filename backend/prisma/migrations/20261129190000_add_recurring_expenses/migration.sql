CREATE TYPE "frequencia_despesa_enum" AS ENUM ('WEEKLY', 'MONTHLY', 'YEARLY');

CREATE TABLE "recorrencia_despesa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "escopo" "escopo_despesa_enum" NOT NULL,
    "casa_id" UUID,
    "usuario_id" UUID,
    "criado_por_usuario_id" UUID NOT NULL,
    "responsavel_usuario_id" UUID,
    "subgrupo_id" UUID,
    "descricao" VARCHAR(255) NOT NULL,
    "valor_total" DECIMAL(12,2) NOT NULL,
    "estrategia_rateio" "estrategia_rateio_enum" NOT NULL,
    "rateio_personalizado" JSONB,
    "frequencia" "frequencia_despesa_enum" NOT NULL,
    "data_inicio" DATE NOT NULL,
    "data_fim" DATE,
    "proxima_data" DATE NOT NULL,
    "proximo_indice" INTEGER NOT NULL DEFAULT 1,
    "encerrada_em" TIMESTAMPTZ(6),
    "encerrada_manualmente" BOOLEAN NOT NULL DEFAULT FALSE,
    "bloqueada_em" TIMESTAMPTZ(6),
    "motivo_bloqueio" VARCHAR(80),
    "criada_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizada_em" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "recorrencia_despesa_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ck_recorrencia_despesa_escopo" CHECK (
        ("escopo" = 'CASA' AND "casa_id" IS NOT NULL AND "usuario_id" IS NULL)
        OR ("escopo" = 'INDIVIDUAL' AND "casa_id" IS NULL AND "usuario_id" IS NOT NULL AND "subgrupo_id" IS NULL)
    ),
    CONSTRAINT "ck_recorrencia_despesa_datas" CHECK (
        "data_inicio" <= COALESCE("data_fim", "data_inicio")
        AND "proximo_indice" >= 1
    )
);

ALTER TABLE "despesa"
    ADD COLUMN "recorrencia_id" UUID,
    ADD COLUMN "data_ocorrencia_original" DATE;

ALTER TABLE "recorrencia_despesa"
    ADD CONSTRAINT "recorrencia_despesa_casa_id_fkey" FOREIGN KEY ("casa_id") REFERENCES "casa"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
    ADD CONSTRAINT "recorrencia_despesa_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
    ADD CONSTRAINT "recorrencia_despesa_criado_por_usuario_id_fkey" FOREIGN KEY ("criado_por_usuario_id") REFERENCES "usuario"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
    ADD CONSTRAINT "recorrencia_despesa_responsavel_usuario_id_fkey" FOREIGN KEY ("responsavel_usuario_id") REFERENCES "usuario"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
    ADD CONSTRAINT "recorrencia_despesa_subgrupo_id_fkey" FOREIGN KEY ("subgrupo_id") REFERENCES "subgrupo"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE "despesa"
    ADD CONSTRAINT "despesa_recorrencia_id_fkey" FOREIGN KEY ("recorrencia_id") REFERENCES "recorrencia_despesa"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

CREATE UNIQUE INDEX "uq_despesa_recorrencia_data_original" ON "despesa"("recorrencia_id", "data_ocorrencia_original");
CREATE INDEX "idx_recorrencia_despesa_casa_cursor" ON "recorrencia_despesa"("casa_id", "encerrada_manualmente", "proxima_data");
CREATE INDEX "idx_recorrencia_despesa_usuario_cursor" ON "recorrencia_despesa"("usuario_id", "encerrada_manualmente", "proxima_data");
