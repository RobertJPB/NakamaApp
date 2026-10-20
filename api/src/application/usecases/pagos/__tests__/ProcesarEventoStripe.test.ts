import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProcesarEventoStripe } from '../ProcesarEventoStripe'
import { createMock } from '../../../../__tests__/testHelpers'
import type { IUsuarioCrudRepository } from '../../../../domain/repositories/IUsuarioRepository'
import type { ISuscripcionRepository } from '../../../../domain/repositories/ISuscripcionRepository'

describe('ProcesarEventoStripe', () => {
  let useCase: ProcesarEventoStripe
  let usuarioRepoMock: { findById: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> }
  let suscripcionRepoMock: {
    findByUsuarioId: ReturnType<typeof vi.fn>
    findByExternalCustomerId: ReturnType<typeof vi.fn>
    upsert: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    usuarioRepoMock = { findById: vi.fn(), update: vi.fn() }
    suscripcionRepoMock = {
      findByUsuarioId: vi.fn(),
      findByExternalCustomerId: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    }
    useCase = new ProcesarEventoStripe(
      createMock<IUsuarioCrudRepository>(usuarioRepoMock),
      createMock<ISuscripcionRepository>(suscripcionRepoMock)
    )
  })

  it('checkout.session.completed activa suscripción y otorga premium', async () => {
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'u1' })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)

    await useCase.execute({
      tipo: 'checkout.session.completed',
      usuarioId: 'u1',
      customerId: 'cus_1',
      subscriptionId: 'sub_1',
    })

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u1', { esPremium: true })
    expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('u1', {
      update: {
        estado: 'activa',
        externalCustomerId: 'cus_1',
        externalSubscriptionId: 'sub_1',
      },
      create: {
        usuarioId: 'u1',
        estado: 'activa',
        externalCustomerId: 'cus_1',
        externalSubscriptionId: 'sub_1',
        proveedor: 'stripe',
        plan: 'plus',
      },
    })
  })

  it('checkout.session.completed es idempotente si ya está activa con el mismo subscriptionId', async () => {
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'u1' })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce({
      id: 'sub-db',
      usuarioId: 'u1',
      estado: 'activa',
      externalSubscriptionId: 'sub_1',
    })

    await useCase.execute({
      tipo: 'checkout.session.completed',
      usuarioId: 'u1',
      customerId: 'cus_1',
      subscriptionId: 'sub_1',
    })

    expect(usuarioRepoMock.update).not.toHaveBeenCalled()
    expect(suscripcionRepoMock.upsert).not.toHaveBeenCalled()
  })

  it('customer.subscription.deleted cancela suscripción y revoca premium', async () => {
    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_id_db',
      usuarioId: 'u1',
      estado: 'activa',
    })

    await useCase.execute({
      tipo: 'customer.subscription.deleted',
      customerId: 'cus_1',
    })

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u1', { esPremium: false })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', {
      estado: 'cancelada',
      externalSubscriptionId: null,
    })
  })

  it('customer.subscription.updated con past_due pasa a impaga con periodo de gracia premium', async () => {
    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_id_db',
      usuarioId: 'u1',
      estado: 'activa',
    })

    await useCase.execute({
      tipo: 'customer.subscription.updated',
      customerId: 'cus_1',
      status: 'past_due',
    })

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u1', { esPremium: true })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', { estado: 'impaga' })
  })

  it('invoice.payment_failed marca impaga manteniendo gracia temporal', async () => {
    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_id_db',
      usuarioId: 'u1',
      estado: 'activa',
    })

    await useCase.execute({
      tipo: 'invoice.payment_failed',
      customerId: 'cus_1',
    })

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u1', { esPremium: true })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', { estado: 'impaga' })
  })
})
