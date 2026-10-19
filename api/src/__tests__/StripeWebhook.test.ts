import { describe, it, expect, vi, beforeEach } from 'vitest'
import { StripeService, STRIPE_WEBHOOK_EVENT } from '../infrastructure/services/StripeService'
import type { StripeWebhookJob } from '../infrastructure/services/StripeService'
import { env } from '../config/env'
import { createMock } from './testHelpers'
import type { IUsuarioCrudRepository } from '../domain/repositories/IUsuarioRepository'
import type { ISuscripcionRepository } from '../domain/repositories/ISuscripcionRepository'
import type { IWebhookEventRepository } from '../domain/repositories/IWebhookEventRepository'
import type { IUnitOfWork } from '../domain/repositories/IUnitOfWork'
import type { IDeferredEventBus } from '../domain/events/IEventBus'

const mockConstructEvent = vi.fn()
vi.mock('stripe', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      webhooks: {
        constructEvent: mockConstructEvent,
      },
    })),
  }
})

function job(id: string, type: string, object: Record<string, unknown>): StripeWebhookJob {
  return {
    eventName: STRIPE_WEBHOOK_EVENT,
    occurredOn: new Date(),
    stripeEventId: id,
    stripeEventType: type,
    data: object,
  }
}

describe('StripeService Webhook', () => {
  let stripeService: StripeService
  let usuarioRepoMock: { findById: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> }
  let suscripcionRepoMock: {
    findByUsuarioId: ReturnType<typeof vi.fn>
    findByExternalCustomerId: ReturnType<typeof vi.fn>
    upsert: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
  }
  let webhookRepoMock: {
    findById: ReturnType<typeof vi.fn>
    create: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
  }
  let unitOfWorkMock: { runInTransaction: ReturnType<typeof vi.fn> }
  let eventBusMock: {
    publish: ReturnType<typeof vi.fn>
    subscribe: ReturnType<typeof vi.fn>
    enqueue: ReturnType<typeof vi.fn>
    dispatchDeferred: ReturnType<typeof vi.fn>
  }
  let constructEventMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.clearAllMocks()
    env.STRIPE_SECRET_KEY = 'sk_test_123'
    env.STRIPE_WEBHOOK_SECRET = 'whsec_123'

    usuarioRepoMock = { findById: vi.fn(), update: vi.fn() }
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
      runInTransaction: vi.fn().mockImplementation(async <T>(work: () => Promise<T>) => work()),
    }
    eventBusMock = {
      publish: vi.fn(),
      subscribe: vi.fn(),
      enqueue: vi.fn().mockResolvedValue('outbox-1'),
      dispatchDeferred: vi.fn(),
    }

    stripeService = new StripeService(
      createMock<IUsuarioCrudRepository>(usuarioRepoMock),
      createMock<ISuscripcionRepository>(suscripcionRepoMock),
      createMock<IWebhookEventRepository>(webhookRepoMock),
      createMock<IUnitOfWork>(unitOfWorkMock),
      createMock<IDeferredEventBus>(eventBusMock)
    )

    constructEventMock = mockConstructEvent
  })

  describe('ingesta (procesarWebhook)', () => {
    it('rechaza un webhook con firma inválida', async () => {
      constructEventMock.mockImplementationOnce(() => {
        throw new Error('Invalid signature')
      })

      await expect(
        stripeService.procesarWebhook('firma_invalida', Buffer.from('{}'))
      ).rejects.toThrow('Firma de webhook inválida')
      expect(eventBusMock.enqueue).not.toHaveBeenCalled()
    })

    it('registra el evento, lo encola y lo despacha fuera de la petición sin tocar el negocio', async () => {
      constructEventMock.mockReturnValueOnce({
        id: 'evt_1',
        type: 'checkout.session.completed',
        data: { object: { client_reference_id: 'user_123' } },
      })

      await stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))

      expect(unitOfWorkMock.runInTransaction).toHaveBeenCalledTimes(1)
      expect(webhookRepoMock.create).toHaveBeenCalledWith({
        id: 'evt_1',
        tipo: 'checkout.session.completed',
      })
      expect(eventBusMock.enqueue).toHaveBeenCalledTimes(1)
      expect(eventBusMock.dispatchDeferred).toHaveBeenCalledWith(
        'outbox-1',
        expect.objectContaining({ stripeEventId: 'evt_1', eventName: STRIPE_WEBHOOK_EVENT })
      )
      expect(usuarioRepoMock.findById).not.toHaveBeenCalled()
      expect(usuarioRepoMock.update).not.toHaveBeenCalled()
    })

    it('ignora eventos duplicados (P2002) respondiendo OK sin encolar ni despachar', async () => {
      constructEventMock.mockReturnValueOnce({
        id: 'evt_dup',
        type: 'checkout.session.completed',
        data: { object: {} },
      })
      webhookRepoMock.create.mockRejectedValueOnce({ code: 'P2002' })

      await expect(
        stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))
      ).resolves.toBeUndefined()

      expect(eventBusMock.dispatchDeferred).not.toHaveBeenCalled()
    })

    it('propaga errores de base de datos distintos de duplicado para que Stripe reintente', async () => {
      constructEventMock.mockReturnValueOnce({
        id: 'evt_err',
        type: 'checkout.session.completed',
        data: { object: {} },
      })
      webhookRepoMock.create.mockRejectedValueOnce(new Error('db down'))

      await expect(
        stripeService.procesarWebhook('firma_valida', Buffer.from('{}'))
      ).rejects.toThrow('db down')
      expect(eventBusMock.dispatchDeferred).not.toHaveBeenCalled()
    })
  })

  describe('procesamiento en segundo plano (aplicarEventoStripe)', () => {
    const checkoutObj = {
      client_reference_id: 'user_123',
      customer: 'cus_123',
      subscription: 'sub_123',
    }
    const upsertArgs = {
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
    }

    it('checkout.session.completed activa esPremium de forma transaccional', async () => {
      usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_123', esPremium: false })
      suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)

      await stripeService.aplicarEventoStripe(
        job('evt_1', 'checkout.session.completed', checkoutObj)
      )

      expect(unitOfWorkMock.runInTransaction).toHaveBeenCalled()
      expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: true })
      expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('user_123', upsertArgs)
    })

    it('se recupera de un fallo parcial aun si esPremium ya era true y la suscripción no estaba activa', async () => {
      usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_123', esPremium: true })
      suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)

      await stripeService.aplicarEventoStripe(
        job('evt_retry', 'checkout.session.completed', checkoutObj)
      )

      expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: true })
      expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith('user_123', upsertArgs)
    })

    it('customer.subscription.deleted desactiva esPremium y limpia externalSubscriptionId', async () => {
      suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
        id: 'sub_id_db',
        usuarioId: 'user_123',
      })

      await stripeService.aplicarEventoStripe(
        job('evt_2', 'customer.subscription.deleted', { customer: 'cus_123' })
      )

      expect(suscripcionRepoMock.findByExternalCustomerId).toHaveBeenCalledWith('cus_123')
      expect(usuarioRepoMock.update).toHaveBeenCalledWith('user_123', { esPremium: false })
      expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_id_db', {
        estado: 'cancelada',
        externalSubscriptionId: null,
      })
    })

    it('si falla la base de datos se propaga el error (el outbox reintenta)', async () => {
      usuarioRepoMock.findById.mockRejectedValueOnce(new Error('db down'))

      await expect(
        stripeService.aplicarEventoStripe(job('evt_3', 'checkout.session.completed', checkoutObj))
      ).rejects.toThrow('db down')
    })

    it('customer.subscription.updated desactiva premium si el status es canceled', async () => {
      suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
        id: 'sub_1',
        usuarioId: 'u_1',
      })

      await stripeService.aplicarEventoStripe(
        job('evt_update', 'customer.subscription.updated', {
          customer: 'cus_123',
          status: 'canceled',
        })
      )

      expect(usuarioRepoMock.update).toHaveBeenCalledWith('u_1', { esPremium: false })
      expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_1', { estado: 'cancelada' })
    })

    it('invoice.payment_failed marca impaga atómicamente', async () => {
      suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
        id: 'sub_1',
        usuarioId: 'u_1',
      })

      await stripeService.aplicarEventoStripe(
        job('evt_failed', 'invoice.payment_failed', { customer: 'cus_123' })
      )

      expect(usuarioRepoMock.update).toHaveBeenCalledWith('u_1', { esPremium: true })
      expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_1', { estado: 'impaga' })
    })

    it('un fallo con rollback se reintenta limpiamente (idempotente)', async () => {
      const evt = job('evt_retry_flow', 'checkout.session.completed', {
        client_reference_id: 'user_999',
        customer: 'cus_999',
        subscription: 'sub_999',
      })

      usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_999', esPremium: false })
      suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)
      usuarioRepoMock.update.mockRejectedValueOnce(new Error('Transaction timeout'))

      await expect(stripeService.aplicarEventoStripe(evt)).rejects.toThrow('Transaction timeout')

      usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'user_999', esPremium: false })
      suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce(null)
      usuarioRepoMock.update.mockResolvedValueOnce(undefined)

      await stripeService.aplicarEventoStripe(evt)

      expect(usuarioRepoMock.update).toHaveBeenCalledTimes(2)
      expect(suscripcionRepoMock.upsert).toHaveBeenCalledWith(
        'user_999',
        expect.objectContaining({
          update: expect.objectContaining({ estado: 'activa', externalSubscriptionId: 'sub_999' }),
        })
      )
    })

    it('customer.subscription.updated con status past_due actualiza a impaga y mantiene esPremium en gracia', async () => {
      suscripcionRepoMock.findByExternalCustomerId.mockResolvedValueOnce({
        id: 'sub_1',
        usuarioId: 'u_1',
      })

      await stripeService.aplicarEventoStripe(
        job('evt_past_due', 'customer.subscription.updated', {
          customer: 'cus_123',
          status: 'past_due',
        })
      )

      expect(usuarioRepoMock.update).toHaveBeenCalledWith('u_1', { esPremium: true })
      expect(suscripcionRepoMock.update).toHaveBeenCalledWith('sub_1', { estado: 'impaga' })
    })

    it('checkout.session.completed es no-op si la suscripción ya está activa con el mismo subscriptionId', async () => {
      usuarioRepoMock.findById.mockResolvedValueOnce({ id: 'u_1', esPremium: true })
      suscripcionRepoMock.findByUsuarioId.mockResolvedValueOnce({
        estado: 'activa',
        externalSubscriptionId: 'sub_active_123',
      })

      await stripeService.aplicarEventoStripe(
        job('evt_active_noop', 'checkout.session.completed', {
          client_reference_id: 'u_1',
          customer: 'cus_active_123',
          subscription: 'sub_active_123',
        })
      )

      expect(usuarioRepoMock.update).not.toHaveBeenCalled()
      expect(suscripcionRepoMock.upsert).not.toHaveBeenCalled()
    })
  })
})
