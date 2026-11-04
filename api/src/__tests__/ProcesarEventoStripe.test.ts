import { describe, it, expect, vi } from 'vitest'
import { ProcesarEventoStripe } from '../application/usecases/pagos/ProcesarEventoStripe'

// Solo se mockean los métodos que usa el caso de uso
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Mock = any

const crear = (suscripcion: unknown = null, usuario: unknown = { id: 'u1' }) => {
  const usuarioRepo: Mock = {
    findById: vi.fn().mockResolvedValue(usuario),
    update: vi.fn().mockResolvedValue({}),
  }
  const suscripcionRepo: Mock = {
    findByUsuarioId: vi.fn().mockResolvedValue(suscripcion),
    findByExternalCustomerId: vi.fn().mockResolvedValue(suscripcion),
    upsert: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
  }
  return { usuarioRepo, suscripcionRepo, uc: new ProcesarEventoStripe(usuarioRepo, suscripcionRepo) }
}

const activa = { id: 's1', usuarioId: 'u1', estado: 'activa', externalSubscriptionId: 'sub_1' }
const inactiva = { id: 's1', usuarioId: 'u1', estado: 'inactiva' }

describe('ProcesarEventoStripe — checkout.session.completed', () => {
  it('ignora eventos incompletos o de usuarios inexistentes', async () => {
    const { uc, usuarioRepo, suscripcionRepo } = crear(null, null)
    await uc.execute({ tipo: 'checkout.session.completed', usuarioId: 'u1' })
    expect(usuarioRepo.findById).not.toHaveBeenCalled()

    await uc.execute({
      tipo: 'checkout.session.completed',
      usuarioId: 'u1',
      customerId: 'cus_1',
      subscriptionId: 'sub_1',
    })
    expect(suscripcionRepo.upsert).not.toHaveBeenCalled()
  })

  it('activa una suscripción nueva', async () => {
    const { uc, usuarioRepo, suscripcionRepo } = crear(null)
    await uc.execute({
      tipo: 'checkout.session.completed',
      usuarioId: 'u1',
      customerId: 'cus_1',
      subscriptionId: 'sub_1',
    })
    expect(usuarioRepo.update).toHaveBeenCalledWith('u1', { esPremium: true })
    expect(suscripcionRepo.upsert).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ update: expect.objectContaining({ estado: 'activa' }) })
    )
  })

  it('no hace nada si la misma suscripción ya está activa (idempotencia)', async () => {
    const { uc, suscripcionRepo } = crear(activa)
    await uc.execute({
      tipo: 'checkout.session.completed',
      usuarioId: 'u1',
      customerId: 'cus_1',
      subscriptionId: 'sub_1',
    })
    expect(suscripcionRepo.upsert).not.toHaveBeenCalled()
  })
})

describe.each(['customer.subscription.deleted', 'customer.subscription.updated', 'invoice.payment_failed'])(
  'ProcesarEventoStripe — %s sin datos',
  (tipo) => {
    it('ignora el evento sin customerId o sin suscripción', async () => {
      const { uc, suscripcionRepo, usuarioRepo } = crear(null)
      await uc.execute({ tipo })
      expect(suscripcionRepo.findByExternalCustomerId).not.toHaveBeenCalled()
      await uc.execute({ tipo, customerId: 'cus_1' })
      expect(usuarioRepo.update).not.toHaveBeenCalled()
    })
  }
)

describe('ProcesarEventoStripe — customer.subscription.deleted', () => {
  it.each([
    ['activa', activa],
    ['inactiva', inactiva],
  ])('cancela una suscripción %s y quita premium', async (_estado, suscripcion) => {
    const { uc, usuarioRepo, suscripcionRepo } = crear({ ...suscripcion })
    await uc.execute({ tipo: 'customer.subscription.deleted', customerId: 'cus_1' })
    expect(usuarioRepo.update).toHaveBeenCalledWith('u1', { esPremium: false })
    expect(suscripcionRepo.update).toHaveBeenCalledWith('s1', {
      estado: 'cancelada',
      externalSubscriptionId: null,
    })
  })
})

describe('ProcesarEventoStripe — customer.subscription.updated', () => {
  it.each([
    ['canceled', activa, 'cancelada', false],
    ['unpaid', inactiva, 'cancelada', false],
    ['past_due', activa, 'impaga', true],
    ['active', inactiva, 'activa', true],
    ['trialing', activa, 'activa', true],
  ])('status %s → %s', async (status, suscripcion, estado, esPremium) => {
    const { uc, usuarioRepo, suscripcionRepo } = crear({ ...suscripcion })
    await uc.execute({ tipo: 'customer.subscription.updated', customerId: 'cus_1', status })
    expect(usuarioRepo.update).toHaveBeenCalledWith('u1', { esPremium })
    expect(suscripcionRepo.update).toHaveBeenCalledWith('s1', { estado })
  })
})

describe('ProcesarEventoStripe — invoice.payment_failed', () => {
  it('marca la suscripción como impaga y mantiene premium en gracia', async () => {
    const { uc, usuarioRepo, suscripcionRepo } = crear({ ...activa })
    await uc.execute({ tipo: 'invoice.payment_failed', customerId: 'cus_1' })
    expect(usuarioRepo.update).toHaveBeenCalledWith('u1', { esPremium: true })
    expect(suscripcionRepo.update).toHaveBeenCalledWith('s1', { estado: 'impaga' })
  })
})
