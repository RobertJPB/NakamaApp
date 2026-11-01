/**
 * Tests de integración: PrismaSuscripcionRepository
 *
 * Se ejecutan solo si TEST_DATABASE_URL está definida.
 * Cubre: create, findByUsuarioId, update, upsert,
 * activarSuscripcionTransaccional y cancelarSuscripcionTransaccional.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../infrastructure/database/prisma/client'
import { PrismaSuscripcionRepository } from '../../infrastructure/repositories/PrismaSuscripcionRepository'

const skip = !process.env.TEST_DATABASE_URL

describe.skipIf(skip)('Integración: PrismaSuscripcionRepository', () => {
  const repo = new PrismaSuscripcionRepository()

  const USUARIO_ID = `int_susc_usr_${Date.now()}`
  let SUSCRIPCION_ID: string

  beforeAll(async () => {
    await prisma.usuario.create({
      data: {
        id: USUARIO_ID,
        email: `${USUARIO_ID}@test.nakama`,
        username: `susc_${Date.now()}`,
        nombreDisplay: 'Suscripcion Test User',
        rol: 'USER',
        esPremium: false,
      },
    })
  })

  afterAll(async () => {
    await prisma.suscripcion.deleteMany({ where: { usuarioId: USUARIO_ID } }).catch(() => {})
    await prisma.usuario.delete({ where: { id: USUARIO_ID } }).catch(() => {})
  })

  // ── Crear ────────────────────────────────────────────────────────────────

  it('create → crea una suscripción con estado activa', async () => {
    const susc = await repo.create({
      usuarioId: USUARIO_ID,
      proveedor: 'stripe',
      estado: 'activa',
      plan: 'plus',
      renovacionAutomatica: true,
      externalCustomerId: 'cus_test_123',
      externalSubscriptionId: 'sub_test_456',
      fechaInicio: new Date(),
    })
    SUSCRIPCION_ID = susc.id
    expect(susc.usuarioId).toBe(USUARIO_ID)
    expect(susc.estado).toBe('activa')
    expect(susc.plan).toBe('plus')
  })

  // ── Búsqueda ─────────────────────────────────────────────────────────────

  it('findByUsuarioId → retorna la suscripción del usuario', async () => {
    const susc = await repo.findByUsuarioId(USUARIO_ID)
    expect(susc).not.toBeNull()
    expect(susc?.id).toBe(SUSCRIPCION_ID)
  })

  it('findByExternalCustomerId → encuentra por customerId de Stripe', async () => {
    const susc = await repo.findByExternalCustomerId('cus_test_123')
    expect(susc).not.toBeNull()
    expect(susc?.usuarioId).toBe(USUARIO_ID)
  })

  // ── Actualizar ───────────────────────────────────────────────────────────

  it('update → cambia el estado a cancelada', async () => {
    const updated = await repo.update(SUSCRIPCION_ID, { estado: 'cancelada' })
    expect(updated.estado).toBe('cancelada')
  })

  // ── Upsert ───────────────────────────────────────────────────────────────

  it('upsert → actualiza si ya existe', async () => {
    const result = await repo.upsert(USUARIO_ID, {
      update: { estado: 'activa', externalSubscriptionId: 'sub_updated' },
      create: {
        usuarioId: USUARIO_ID,
        estado: 'activa',
        proveedor: 'stripe',
        plan: 'plus',
      },
    })
    expect(result.estado).toBe('activa')
    expect(result.externalSubscriptionId).toBe('sub_updated')
  })

  // ── Transacciones ─────────────────────────────────────────────────────────

  it('cancelarSuscripcionTransaccional → pone esPremium=false y estado=cancelada', async () => {
    await repo.cancelarSuscripcionTransaccional(SUSCRIPCION_ID, USUARIO_ID)
    const usuario = await prisma.usuario.findUnique({ where: { id: USUARIO_ID } })
    const susc = await repo.findByUsuarioId(USUARIO_ID)
    expect(usuario?.esPremium).toBe(false)
    expect(susc?.estado).toBe('cancelada')
  })

  it('activarSuscripcionTransaccional → pone esPremium=true', async () => {
    await repo.activarSuscripcionTransaccional(USUARIO_ID, 'cus_reactivated', 'sub_reactivated')
    const usuario = await prisma.usuario.findUnique({ where: { id: USUARIO_ID } })
    expect(usuario?.esPremium).toBe(true)
  })
})
