-- AlterTable
ALTER TABLE "sistema"."outbox_events" ADD COLUMN "reclamado_en" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "outbox_events_estado_reclamado_en_idx" ON "sistema"."outbox_events"("estado", "reclamado_en");
