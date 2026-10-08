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
  let constructEventMock: any

  beforeEach(() => {
    vi.clearAllMocks()
    env.STRIPE_SECRET_KEY = 'sk_test_123'
    env.STRIPE_WEBHOOK_SECRET = 'whsec_123'

    usuarioRepoMock = {
      findById: vi.fn(),
      findByStripeCustomerId: vi.fn(),
      update: vi.fn(),
    }

    stripeService = new StripeService(usuarioRepoMock)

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

    expect(usuarioRepoMock.findById).toHaveBeenCalledWith('user_123')
    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', {
      esPremium: true,
      stripeCustomerId: 'cus_123',
      stripeSubscriptionId: 'sub_123',
    })
  })

  it('debe procesar customer.subscription.deleted y desactivar esPremium', async () => {
    constructEventMock.mockReturnValueOnce({
      type: 'customer.subscription.deleted',
      data: {
        object: {
          customer: 'cus_123',
        },
      },
    })

    usuarioRepoMock.findByStripeCustomerId.mockResolvedValueOnce({
      id: 'user_123',
      esPremium: true,
    })

    await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

    expect(usuarioRepoMock.findByStripeCustomerId).toHaveBeenCalledWith('cus_123')
    expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', {
      esPremium: false,
      stripeSubscriptionId: undefined,
    })
  })
})
