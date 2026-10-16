-- CreateTable
CREATE TABLE "social"."suscripciones" (
    "id" TEXT NOT NULL,
    "usuario_id" TEXT NOT NULL,
    "proveedor" VARCHAR(50) NOT NULL DEFAULT 'stripe',
    "estado" VARCHAR(50) NOT NULL DEFAULT 'activa',
    "plan" VARCHAR(50) NOT NULL DEFAULT 'plus',
    "renovacion_automatica" BOOLEAN NOT NULL DEFAULT true,
    "fecha_inicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_fin" TIMESTAMP(3),
    "external_customer_id" TEXT,
    "external_subscription_id" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "suscripciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sistema"."webhook_events" (
    "id" TEXT NOT NULL,
    "tipo" VARCHAR(100) NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "suscripciones_usuario_id_key" ON "social"."suscripciones"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "suscripciones_external_customer_id_key" ON "social"."suscripciones"("external_customer_id");

-- CreateIndex
CREATE UNIQUE INDEX "suscripciones_external_subscription_id_key" ON "social"."suscripciones"("external_subscription_id");

-- AddForeignKey
ALTER TABLE "social"."suscripciones" ADD CONSTRAINT "suscripciones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "social"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: Migrar suscripciones existentes deduciendo su estado real (activa si es_premium=true y vigente, cancelada en caso contrario)
INSERT INTO "social"."suscripciones" (
    "id",
    "usuario_id",
    "proveedor",
    "estado",
    "plan",
    "renovacion_automatica",
    "fecha_inicio",
    "fecha_fin",
    "external_customer_id",
    "external_subscription_id",
    "creado_en",
    "actualizado_en"
)
SELECT
    gen_random_uuid()::text,
    "id",
    'stripe',
    CASE
        WHEN "es_premium" = true AND ("premium_hasta" IS NULL OR "premium_hasta" > NOW()) THEN 'activa'
        ELSE 'cancelada'
    END,
    'plus',
    CASE
        WHEN "es_premium" = true AND "stripe_subscription_id" IS NOT NULL THEN true
        ELSE false
    END,
    COALESCE("creado_en", NOW()),
    "premium_hasta",
    "stripe_customer_id",
    "stripe_subscription_id",
    NOW(),
    NOW()
FROM "social"."usuarios"
WHERE "stripe_customer_id" IS NOT NULL
ON CONFLICT ("usuario_id") DO NOTHING;

-- AlterTable
ALTER TABLE "social"."usuarios" DROP COLUMN "stripe_customer_id",
DROP COLUMN "stripe_subscription_id";
