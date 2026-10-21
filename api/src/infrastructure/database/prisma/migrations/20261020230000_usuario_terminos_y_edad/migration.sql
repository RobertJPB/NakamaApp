-- AlterTable
ALTER TABLE "social"."usuarios" 
  ADD COLUMN "terminos_aceptados_en" TIMESTAMP(3),
  ADD COLUMN "terminos_version" VARCHAR(20),
  ADD COLUMN "edad_confirmada" BOOLEAN NOT NULL DEFAULT false;
