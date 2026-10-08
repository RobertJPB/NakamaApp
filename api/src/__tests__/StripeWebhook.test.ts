import { describe, it, expect, vi, beforeEach } from 'vitest'
import { StripeService } from '../application/services/pagos/StripeService'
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
      findByExternalCustomerId: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    }

    webhookRepoMock = {
      create: vi.fn(),
      delete: vi.fn(),
    }

    stripeService = new StripeService(usuarioRepoMock, suscripcionRepoMock, webhookRepoMock)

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

  it('debe procesar checkout.session.completed y activar esPremium', async () => {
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

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(webhookRepoMock.create).toHaveBeenCalledWith({ id: 'evt_1', tipo: 'checkout.session.completed' })
    expect(usuarioRepoMock.findById).toHaveBeenCalledWith('user_123')
    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: true })
    expect(suscripcionRepoMock.upsert).toHaveBeenCalled()
  })

  it('debe procesar customer.subscription.deleted y desactivar esPremium', async () => {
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
    expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', { estado: 'cancelada', externalSubscriptionId: undefined })
  })

  it('borra el webhook si falla el procesamiento para permitir reintento', async () => {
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

    await expect(stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))).rejects.toThrow('db down')

    expect(webhookRepoMock.delete).toHaveBeenCalledWith('evt_3')
  })
})
