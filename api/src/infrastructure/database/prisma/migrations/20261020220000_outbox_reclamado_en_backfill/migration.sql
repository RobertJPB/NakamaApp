-- Backfill legacy rows: asegurar que filas anteriores tengan reclamado_en inicializado
UPDATE "sistema"."outbox_events" SET "reclamado_en" = "creado_en" WHERE "reclamado_en" IS NULL;
