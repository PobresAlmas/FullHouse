ALTER TABLE "pet"
ADD COLUMN "especie_personalizada" BOOLEAN NOT NULL DEFAULT false;

UPDATE "pet"
SET "especie_personalizada" = true
WHERE "especie" NOT IN ('Cachorro', 'Gato', 'Pássaro', 'Coelho', 'Outro');
