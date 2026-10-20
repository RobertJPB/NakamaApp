import { logger } from '../../utils/logger'
import Stripe from 'stripe'
import { IUsuarioCrudRepository } from '../../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../../domain/repositories/ISuscripcionRepository'
import { IWebhookEventRepository } from '../../domain/repositories/IWebhookEventRepository'
import { IUnitOfWork } from '../../domain/repositories/IUnitOfWork'
import { IDeferredEventBus, IDomainEvent } from '../../domain/events/IEventBus'
import { env } from '../../config/env'
import { IStripeService } from '../../domain/services/IStripeService'
import { SuscripcionEntity } from '../../domain/entities/SuscripcionEntity'
import { Suscripcion } from '../../domain/entities/Suscripcion'

export const STRIPE_WEBHOOK_EVENT = 'stripe.webhook'

/** Evento encolado en el outbox: contiene lo mínimo del evento de Stripe para procesarlo fuera de la petición. */
export interface StripeWebhookJob extends IDomainEvent {
  stripeEventId: string
  stripeEventType: string
  data: Stripe.Event.Data.Object | Record<string, unknown>
}

export class StripeService implements IStripeService {
  private stripe: Stripe | null = null

  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository,
    private readonly suscripcionRepo: ISuscripcionRepository,
    private readonly webhookRepo: IWebhookEventRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly eventBus: IDeferredEventBus
  ) {
    if (env.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(env.STRIPE_SECRET_KEY)
    }
  }

  async crearCheckoutSession(usuarioId: string, email: string): Promise<string | null> {
    if (!this.stripe) {
      logger.warn('STRIPE_SECRET_KEY is not configured')
      return null
    }
    try {
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'subscription',
        customer_email: email,
        client_reference_id: usuarioId,
        line_items: [
          {
            price: env.STRIPE_PRICE_ID,
            quantity: 1,
          },
        ],
        success_url: `${env.FRONTEND_URL}/premium?success=true`,
        cancel_url: `${env.FRONTEND_URL}/premium?canceled=true`,
      })

      return session.url
    } catch (error) {
      logger.error({ err: error }, '[StripeService] Error creando checkout:')
      return null
    }
  }

  async cancelarSuscripcion(subscriptionId: string): Promise<void> {
    if (!this.stripe) {
      throw new Error('STRIPE_SECRET_KEY no configurado: no se puede cancelar la suscripción')
    }
    try {
      await this.stripe.subscriptions.cancel(subscriptionId)
      logger.info(`[StripeService] Cancelled subscription ${subscriptionId}`)
    } catch (error) {
      const err = error as { code?: string; statusCode?: number; message?: string }
      const yaCancelada =
        err.code === 'resource_missing' ||
        (err.statusCode === 404 && err.code !== undefined) ||
        /already (been )?canceled|No such subscription/i.test(err.message ?? '')
      if (yaCancelada) {
        logger.info(`[StripeService] Suscripción ${subscriptionId} ya estaba cancelada`)
        return
      }
      logger.error({ err: error }, '[StripeService] Error cancelling subscription:')
      throw error
    }
  }

  /**
   * Ingesta rápida del webhook: verifica la firma, registra el evento (idempotencia) y lo encola
   * en el outbox dentro de UNA transacción corta (2 escrituras). El procesamiento de negocio
   * ocurre fuera de la petición (ver {@link aplicarEventoStripe}); si falla, el outbox lo reintenta.
   */
  async procesarWebhook(firma: string, rawBody: Buffer): Promise<void> {
    if (!this.stripe || !env.STRIPE_WEBHOOK_SECRET) {
      throw new Error('Stripe is not configured')
    }

    let event: Stripe.Event
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, firma, env.STRIPE_WEBHOOK_SECRET)
    } catch (err: unknown) {
      logger.error({ err }, 'Webhook Error')
      throw new Error('Firma de webhook inválida')
    }

    const job: StripeWebhookJob = {
      eventName: STRIPE_WEBHOOK_EVENT,
      occurredOn: new Date(),
      stripeEventId: event.id,
      stripeEventType: event.type,
      data: event.data.object,
    }

    let outboxId: string
    try {
      outboxId = await this.unitOfWork.runInTransaction(async () => {
        // Idempotencia: la PK de webhook_events rechaza reintentos de Stripe del mismo evento
        await this.webhookRepo.create({ id: event.id, tipo: event.type })
        return this.eventBus.enqueue(job)
      })
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === 'P2002') {
        logger.info(`[Stripe Webhook] Evento ignorado (ya recibido): ${event.id}`)
        return
      }
      throw err
    }

    // Procesamiento fuera de la petición; el cron del outbox reintenta si falla
    this.eventBus.dispatchDeferred(outboxId, job)
  }

  /** Handler del outbox: aplica el efecto de negocio de un evento de Stripe ya encolado (idempotente). */
  async aplicarEventoStripe(job: StripeWebhookJob): Promise<void> {
    const { stripeEventType: type, data } = job

    await this.unitOfWork.runInTransaction(async () => {
      if (type === 'checkout.session.completed') {
        const session = data as Stripe.Checkout.Session
        const usuarioId = session.client_reference_id
        const customerId = session.customer as string
        const subscriptionId = session.subscription as string

        if (usuarioId && customerId && subscriptionId) {
          // Secuencial a propósito: dentro de una transacción todas las consultas comparten una conexión
          const user = await this.usuarioRepo.findById(usuarioId)
          if (user) {
            const suscripcionActual = await this.suscripcionRepo.findByUsuarioId(usuarioId)
            const entidad = suscripcionActual
              ? new SuscripcionEntity(suscripcionActual)
              : new SuscripcionEntity({
                  usuarioId,
                  estado: 'inactiva',
                  plan: 'plus',
                  proveedor: 'stripe',
                })

            const yaEstaActiva =
              entidad.estaActiva() && entidad.externalSubscriptionId === subscriptionId

            if (!yaEstaActiva) {
              entidad.activar()
              await this.usuarioRepo.update(usuarioId, { esPremium: entidad.tieneAccesoPremium() })
              await this.suscripcionRepo.upsert(usuarioId, {
                update: {
                  estado: entidad.estado,
                  externalCustomerId: customerId,
                  externalSubscriptionId: subscriptionId,
                },
                create: {
                  usuarioId,
                  estado: entidad.estado,
                  externalCustomerId: customerId,
                  externalSubscriptionId: subscriptionId,
                  proveedor: 'stripe',
                  plan: 'plus',
                },
              })
              logger.info(
                `[Stripe Webhook] Suscripción activada transaccionalmente para el usuario ${usuarioId}`
              )
            }
          }
        }
      } else if (type === 'customer.subscription.deleted') {
        const subscription = data as Stripe.Subscription
        const customerId = subscription.customer as string

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            const entidad = new SuscripcionEntity(suscripcion as Suscripcion)
            if (entidad.estaActiva()) {
              entidad.cancelar()
            } else {
              entidad.forzarCancelacion()
            }
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: false })
            await this.suscripcionRepo.update(suscripcion.id, {
              estado: entidad.estado,
              externalSubscriptionId: null,
            })
            logger.info(
              `[Stripe Webhook] Suscripción cancelada para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      } else if (type === 'customer.subscription.updated') {
        const subscription = data as Stripe.Subscription
        const customerId = subscription.customer as string
        const status = subscription.status

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            const entidad = new SuscripcionEntity(suscripcion as Suscripcion)
            let esPremium = true
            if (status === 'canceled' || status === 'unpaid') {
              if (entidad.estaActiva()) {
                entidad.cancelar()
              } else {
                entidad.forzarCancelacion()
              }
              esPremium = false
            } else if (status === 'past_due') {
              entidad.marcarImpaga()
              // Gracia temporal: no quitamos el esPremium de inmediato
              esPremium = true
            } else if (status === 'active') {
              entidad.activar()
              esPremium = true
            }
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium })
            await this.suscripcionRepo.update(suscripcion.id, { estado: entidad.estado })
            logger.info(
              `[Stripe Webhook] Suscripción actualizada a ${entidad.estado} para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      } else if (type === 'invoice.payment_failed') {
        const invoice = data as Stripe.Invoice
        const customerId = invoice.customer as string

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            const entidad = new SuscripcionEntity(suscripcion as Suscripcion)
            entidad.marcarImpaga()
            // Periodo de gracia: dejamos esPremium igual, pero marcamos suscripcion impaga transaccionalmente
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: true })
            await this.suscripcionRepo.update(suscripcion.id, { estado: entidad.estado })
            logger.info(
              `[Stripe Webhook] Pago fallido, suscripción impaga para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      }
    })
  }
}
