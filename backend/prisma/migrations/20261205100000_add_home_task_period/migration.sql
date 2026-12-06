CREATE TYPE "periodo_tarefas_home_enum" AS ENUM ('DAY', 'WEEK', 'MONTH');

ALTER TABLE "usuario"
ADD COLUMN "periodo_tarefas_home" "periodo_tarefas_home_enum" NOT NULL DEFAULT 'DAY';
