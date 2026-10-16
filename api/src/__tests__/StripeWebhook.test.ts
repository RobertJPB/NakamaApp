import { describe, it, expect, vi, beforeEach } from 'vitest'
import { StripeService } from '../infrastructure/services/StripeService'
import { env } from '../config/env'

vi.mock('stripe', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      webhooks: {
        constructEvent: vi.fn(),
      },
    })),
  }
})

describe('StripeService Webhook', () => {
  let stripeService: StripeService
  let usuarioRepoMock: any
  let suscripcionRepoMock: any
  let webhookRepoMock: any
  let unitOfWorkMock: any
  let constructEventMock: any

  beforeEach(() => {
    vi.clearAllMocks()
    env.STRIPE_SECRET_KEY = 'sk_test_123'
    env.STRIPE_WEBHOOK_SECRET = 'whsec_123'

    usuarioRepoMock = {
      findById: vi.fn(),
      update: vi.fn(),
    }

    suscripcionRepoMock = {
      findByUsuarioId: vi.fn(),
      findByExternalCustomerId: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    }

    webhookRepoMock = {
      findById: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      delete: vi.fn(),
    }

    unitOfWorkMock = {
      runInTransaction: vi.fn().mockImplementation(async (work: () => Promise<any>) => work()),
    }

    stripeService = new StripeService(
      usuarioRepoMock,
      suscripcionRepoMock,
      webhookRepoMock,
      unitOfWorkMock
    )

    // Acceder a la instancia mockeada de stripe
    const stripeInstance = (stripeService as any).stripe
    constructEventMock = stripeInstance.webhooks.constructEvent
  })

  it('debe rechazar un webhook con firma inválida', async () => {
    constructEventMock.mockImplementationOnce(() => {
      throw new Error('Invalid signature')
    })

    await expect(
      stripeService.procesarWebhook('firma_invalida', Buffer.from('{}'))
    ).rejects.toThrow('Firma de webhook inválida')
  })

  it('debe ignorar eventos duplicados sin crear duplicados ni procesar de nuevo', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_dup',
      type: 'checkout.session.completed',
      data: { object: {} },
    })

    webhookRepoMock.findById.mockResolvedValueOnce({
      id: 'evt_dup',
      tipo: 'checkout.session.completed',
      creadoEn: new Date(),
    })

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(unitOfWorkMock.runInTransaction).toHaveBeenCalled()
    expect(webhookRepoMock.create).not.toHaveBeenCalled()
    expect(usuarioRepoMock.findById).not.toHaveBeenCalled()
  })

  it('debe procesar checkout.session.completed y activar esPremium de forma transaccional', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'user_123',
          customer: 'cus_123',
          subscription: 'sub_123',
        },
      },
    })

    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_123', esPremium: false })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(unitOfWorkMock.runInTransaction).toHaveBeenCalled()
    expect(webhookRepoMock.create).toHaveBeenCalledWith({
      id: 'evt_1',
      tipo: 'checkout.session.completed',
    })
    expect(usuarioRepoMock.findById).toHaveBeenCalledWith('user_123')
    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: true })
    expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('user_123', {
      update: {
        estado: 'activa',
        externalCustomerId: 'cus_123',
        externalSubscriptionId: 'sub_123',
      },
      create: {
        usuarioId: 'user_123',
        estado: 'activa',
        externalCustomerId: 'cus_123',
        externalSubscriptionId: 'sub_123',
        proveedor: 'stripe',
        plan: 'plus',
      },
    })
  })

  it('debe recuperarse de un fallo parcial: procesar reintento aun cuando esPremium ya era true si la suscripción no estaba activa', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_retry',
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'user_123',
          customer: 'cus_123',
          subscription: 'sub_123',
        },
      },
    })

    // Simula fallo parcial anterior: el usuario quedó con esPremium: true pero no hay suscripción activa
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_123', esPremium: true })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: true })
    expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('user_123', {
      update: {
        estado: 'activa',
        externalCustomerId: 'cus_123',
        externalSubscriptionId: 'sub_123',
      },
      create: {
        usuarioId: 'user_123',
        estado: 'activa',
        externalCustomerId: 'cus_123',
        externalSubscriptionId: 'sub_123',
        proveedor: 'stripe',
        plan: 'plus',
      },
    })
  })

  it('debe procesar customer.subscription.deleted y desactivar esPremium limpiando externalSubscriptionId', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_2',
      type: 'customer.subscription.deleted',
      data: {
        object: {
          customer: 'cus_123',
        },
      },
    })

    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_id_db',
      usuarioId: 'user_123',
    })

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(suscripcionRepoMock.findByExternalCustomerId).toHaveBeenCalledWith('cus_123')
    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: false })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', {
      estado: 'cancelada',
      externalSubscriptionId: null,
    })
  })

  it('si falla la base de datos dentro de la transacción, se aborta y se propaga el error para reintento', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_3',
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'user_123',
          customer: 'cus_123',
          subscription: 'sub_123',
        },
      },
    })

    usuarioRepoMock.findById.mockRejectedValueOnce(new Error('db down'))

    await expect(stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))).rejects.toThrow(
      'db down'
    )

    expect(unitOfWorkMock.runInTransaction).toHaveBeenCalled()
  })

  it('procesa customer.subscription.updated desactivando premium si el status es canceled o unpaid', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_update',
      type: 'customer.subscription.updated',
      data: {
        object: {
          customer: 'cus_123',
          status: 'canceled',
        },
      },
    })

    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_1',
      usuarioId: 'u_1',
    })

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u_1', { esPremium: false })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_1', { estado: 'cancelada' })
  })

  it('procesa invoice.payment_failed marcando impaga atómicamente', async () => {
    constructEventMock.mockReturnValueOnce({
      id: 'evt_failed',
      type: 'invoice.payment_failed',
      data: {
        object: {
          customer: 'cus_123',
        },
      },
    })

    suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
      id: 'sub_1',
      usuarioId: 'u_1',
    })

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(usuarioRepoMock.update).toHaveBeenCalledWith('u_1', { esPremium: true })
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_1', { estado: 'impaga' })
  })

  it('escenario: fallo dentro de la transacción hace rollback completo y el reintento de Stripe se procesa limpiamente', async () => {
    const webhookEvent = {
      id: 'evt_retry_flow',
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'user_999',
          customer: 'cus_999',
          subscription: 'sub_999',
        },
      },
    }

    // Intento 1: falla en usuarioRepo.update
    constructEventMock.mockReturnValueOnce(webhookEvent)
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_999', esPremium: false })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)
    usuarioRepoMock.update.mockRejectedValueOnce(new Error('Transaction timeout'))

    await expect(stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))).rejects.toThrow(
      'Transaction timeout'
    )

    // Intento 2 (Reintento de Stripe): webhook vuelve a llegar y esta vez la base de datos responde
    constructEventMock.mockReturnValueOnce(webhookEvent)
    usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_999', esPremium: false })
    suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)
    usuarioRepoMock.update.mockResolvedValueOnce(undefined)
    suscripcionRepoMock.upsert.mockResolvedValueOnce(undefined)

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(usuarioRepoMock.update).toHaveBeenCalledTimes(2)
    expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('user_999', {
      update: {
        estado: 'activa',
        externalCustomerId: 'cus_999',
        externalSubscriptionId: 'sub_999',
      },
      create: {
        usuarioId: 'user_999',
        estado: 'activa',
        externalCustomerId: 'cus_999',
        externalSubscriptionId: 'sub_999',
        proveedor: 'stripe',
        plan: 'plus',
      },
    })
  })
})
