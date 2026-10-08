-- AlterTable
ALTER TABLE "social"."Usuario" DROP COLUMN "stripeCustomerId",
DROP COLUMN "stripeSubscriptionId";

-- CreateTable
CREATE TABLE "social"."Suscripcion" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "proveedor" TEXT NOT NULL DEFAULT 'stripe',
    "estado" TEXT NOT NULL DEFAULT 'activa',
    "plan" TEXT NOT NULL DEFAULT 'plus',
    "renovacionAutomatica" BOOLEAN NOT NULL DEFAULT true,
    "fechaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaFin" TIMESTAMP(3),
    "externalCustomerId" TEXT,
    "externalSubscriptionId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Suscripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sistema"."WebhookEvent" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Suscripcion_usuarioId_key" ON "social"."Suscripcion"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Suscripcion_externalCustomerId_key" ON "social"."Suscripcion"("externalCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Suscripcion_externalSubscriptionId_key" ON "social"."Suscripcion"("externalSubscriptionId");

-- AddForeignKey
ALTER TABLE "social"."Suscripcion" ADD CONSTRAINT "Suscripcion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "social"."Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
