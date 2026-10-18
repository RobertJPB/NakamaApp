-- Índice para /api/resenas/recientes (filtro es_publica + orden por creado_en DESC).
-- IF NOT EXISTS: en bases donde se creó manualmente (dev/producción) la migración es un no-op.
CREATE INDEX IF NOT EXISTS "resenas_es_publica_creado_en_idx" ON "contenido"."resenas"("es_publica", "creado_en" DESC);
