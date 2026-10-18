-- AlterEnum
ALTER TYPE "sistema"."TipoNotificacion" ADD VALUE IF NOT EXISTS 'like_publicacion';

-- AlterTable
ALTER TABLE "comunidad"."comunidades" ADD COLUMN IF NOT EXISTS "es_privada" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE IF NOT EXISTS "comunidad"."comunidad_solicitudes" (
    "id" TEXT NOT NULL,
    "comunidad_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'pendiente',
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comunidad_solicitudes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "comunidad_solicitudes_comunidad_id_idx" ON "comunidad"."comunidad_solicitudes"("comunidad_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "comunidad_solicitudes_usuario_id_idx" ON "comunidad"."comunidad_solicitudes"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "comunidad_solicitudes_comunidad_id_usuario_id_key" ON "comunidad"."comunidad_solicitudes"("comunidad_id", "usuario_id");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'comunidad_solicitudes_comunidad_id_fkey'
    ) THEN
        ALTER TABLE "comunidad"."comunidad_solicitudes" 
        ADD CONSTRAINT "comunidad_solicitudes_comunidad_id_fkey" 
        FOREIGN KEY ("comunidad_id") REFERENCES "comunidad"."comunidades"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'comunidad_solicitudes_usuario_id_fkey'
    ) THEN
        ALTER TABLE "comunidad"."comunidad_solicitudes" 
        ADD CONSTRAINT "comunidad_solicitudes_usuario_id_fkey" 
        FOREIGN KEY ("usuario_id") REFERENCES "social"."usuarios"("id") 
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
