/**
 * Tests de integración: PrismaOutboxRepository
 *
 * Se ejecutan contra un PostgreSQL real si TEST_DATABASE_URL está definida.
 * Valida la sintaxis SQL de claimById y claimPendientes (FOR UPDATE SKIP LOCKED en subconsulta),
 * la concurrencia atómica y el ciclo de vida del Outbox.
 */
import { describe, it, expect, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaOutboxRepository } from '../../infrastructure/repositories/PrismaOutboxRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaOutboxRepository', () => {
  const repo = new PrismaOutboxRepository()
  const createdIds: string[] = []

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.outboxEvent.deleteMany({
        where: { id: { in: createdIds } },
      })
    }
  })

  it('guarda un evento outbox en estado PENDIENTE', async () => {
    const event = await repo.create({
      eventName: 'TEST_EVENT',
      payload: { data: 'hello' },
    })
    createdIds.push(event.id)

    const raw = await prisma.outboxEvent.findUnique({ where: { id: event.id } })
    expect(raw).not.toBeNull()
    expect(raw?.estado).toBe('PENDIENTE')
    expect(raw?.intentos).toBe(0)
  })

  it('claimById reclama atómicamente con SQL válido y pasa a EN_PROCESO', async () => {
    const event = await repo.create({
      eventName: 'STRIPE_WEBHOOK_RECEIVED',
      payload: { customerId: 'cus_123' },
    })
    createdIds.push(event.id)

    // Reclamar por ID (prueba de sintaxis PostgreSQL real)
    const claimed = await repo.claimById(event.id)
    expect(claimed).not.toBeNull()
    expect(claimed?.id).toBe(event.id)
    expect(claimed?.estado).toBe('EN_PROCESO')
    expect(claimed?.reclamadoEn).toBeInstanceOf(Date)

    // Segundo claimById inmediato devuelve null (ya está EN_PROCESO y dentro de la ventana de 5m)
    const claimedAgain = await repo.claimById(event.id)
    expect(claimedAgain).toBeNull()
  })

  it('marcarProcesado marca el evento como PROCESADO y claimById lo ignora', async () => {
    const event = await repo.create({
      eventName: 'REPORTE_RESUELTO',
      payload: { reporteId: 'rep_1' },
    })
    createdIds.push(event.id)

    const claimed = await repo.claimById(event.id)
    expect(claimed).not.toBeNull()

    await repo.marcarProcesado(event.id)

    const raw = await prisma.outboxEvent.findUnique({ where: { id: event.id } })
    expect(raw?.estado).toBe('PROCESADO')
    expect(raw?.procesadoEn).toBeInstanceOf(Date)

    // Un evento procesado ya no puede ser reclamado
    const claimedAfter = await repo.claimById(event.id)
    expect(claimedAfter).toBeNull()
  })

  it('marcarFallido incrementa intentos y claimById puede volver a tomarlo si no excedió 5 intentos', async () => {
    const event = await repo.create({
      eventName: 'PAGO_FALLIDO',
      payload: { attempt: 1 },
    })
    createdIds.push(event.id)

    const claimed = await repo.claimById(event.id)
    expect(claimed).not.toBeNull()

    await repo.marcarFallido(event.id, 'Connection timeout')

    const raw = await prisma.outboxEvent.findUnique({ where: { id: event.id } })
    expect(raw?.estado).toBe('FALLIDO')
    expect(raw?.intentos).toBe(1)
    expect(raw?.ultimoError).toContain('Connection timeout')

    // Al estar FALLIDO con intentos < 5, claimById puede volver a tomarlo
    const reclaimed = await repo.claimById(event.id)
    expect(reclaimed).not.toBeNull()
    expect(reclaimed?.estado).toBe('EN_PROCESO')
  })

  it('claimPendientes reclama eventos pendientes en lote usando FOR UPDATE SKIP LOCKED', async () => {
    const eventA = await repo.create({
      eventName: 'BATCH_1',
      payload: { idx: 1 },
    })
    const eventB = await repo.create({
      eventName: 'BATCH_2',
      payload: { idx: 2 },
    })
    createdIds.push(eventA.id, eventB.id)

    const claimedList = await repo.claimPendientes(10)
    const claimedIds = claimedList.map((e) => e.id)
    expect(claimedIds).toContain(eventA.id)
    expect(claimedIds).toContain(eventB.id)

    // Ambos deben estar ahora en EN_PROCESO
    for (const id of [eventA.id, eventB.id]) {
      const row = await prisma.outboxEvent.findUnique({ where: { id } })
      expect(row?.estado).toBe('EN_PROCESO')
    }
  })
})
