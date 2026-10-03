-- CreateTable
CREATE TABLE IF NOT EXISTS "social"."usuario_bloqueos" (
    "bloqueador_id" TEXT NOT NULL,
    "bloqueado_id" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuario_bloqueos_pkey" PRIMARY KEY ("bloqueador_id","bloqueado_id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "comunidad"."comunidad_baneos" (
    "comunidad_id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "motivo" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comunidad_baneos_pkey" PRIMARY KEY ("comunidad_id","usuario_id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "usuario_bloqueos_bloqueado_id_idx" ON "social"."usuario_bloqueos"("bloqueado_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "comunidad_baneos_usuario_id_idx" ON "comunidad"."comunidad_baneos"("usuario_id");

-- AddForeignKey
ALTER TABLE "social"."usuario_bloqueos" ADD CONSTRAINT "usuario_bloqueos_bloqueador_id_fkey" FOREIGN KEY ("bloqueador_id") REFERENCES "social"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social"."usuario_bloqueos" ADD CONSTRAINT "usuario_bloqueos_bloqueado_id_fkey" FOREIGN KEY ("bloqueado_id") REFERENCES "social"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comunidad"."comunidad_baneos" ADD CONSTRAINT "comunidad_baneos_comunidad_id_fkey" FOREIGN KEY ("comunidad_id") REFERENCES "comunidad"."comunidades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comunidad"."comunidad_baneos" ADD CONSTRAINT "comunidad_baneos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "social"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Composite Indexes
CREATE INDEX IF NOT EXISTS "resenas_anime_id_creado_en_idx" ON "contenido"."resenas"("anime_id", "creado_en");
CREATE INDEX IF NOT EXISTS "resenas_usuario_id_creado_en_idx" ON "contenido"."resenas"("usuario_id", "creado_en");

CREATE INDEX IF NOT EXISTS "resenas_manga_manga_id_creado_en_idx" ON "contenido"."resenas_manga"("manga_id", "creado_en");
CREATE INDEX IF NOT EXISTS "resenas_manga_usuario_id_creado_en_idx" ON "contenido"."resenas_manga"("usuario_id", "creado_en");

CREATE INDEX IF NOT EXISTS "publicaciones_usuario_id_creado_en_idx" ON "comunidad"."publicaciones"("usuario_id", "creado_en");
CREATE INDEX IF NOT EXISTS "publicaciones_comunidad_id_creado_en_idx" ON "comunidad"."publicaciones"("comunidad_id", "creado_en");

CREATE INDEX IF NOT EXISTS "comentarios_publicacion_id_creado_en_idx" ON "comunidad"."comentarios"("publicacion_id", "creado_en");
CREATE INDEX IF NOT EXISTS "comentarios_resena_id_creado_en_idx" ON "comunidad"."comentarios"("resena_id", "creado_en");
CREATE INDEX IF NOT EXISTS "comentarios_padre_id_creado_en_idx" ON "comunidad"."comentarios"("padre_id", "creado_en");

CREATE INDEX IF NOT EXISTS "notificaciones_usuario_id_creado_en_leida_idx" ON "sistema"."notificaciones"("usuario_id", "creado_en", "leida");
CREATE INDEX IF NOT EXISTS "feed_usuario_id_creado_en_idx" ON "sistema"."feed"("usuario_id", "creado_en");
