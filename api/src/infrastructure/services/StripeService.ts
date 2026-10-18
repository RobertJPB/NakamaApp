import { logger } from '../../utils/logger'
import Stripe from 'stripe'
import { IUsuarioCrudRepository } from '../../domain/repositories/IUsuarioRepository'
import { ISuscripcionRepository } from '../../domain/repositories/ISuscripcionRepository'
import { IWebhookEventRepository } from '../../domain/repositories/IWebhookEventRepository'
import { IUnitOfWork } from '../../domain/repositories/IUnitOfWork'
import { env } from '../../config/env'
import { IStripeService } from '../../domain/services/IStripeService'

export class StripeService implements IStripeService {
  private stripe: Stripe | null = null

  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository,
    private readonly suscripcionRepo: ISuscripcionRepository,
    private readonly webhookRepo: IWebhookEventRepository,
    private readonly unitOfWork: IUnitOfWork
  ) {
    if (env.STRIPE_SECRET_KEY) {
      this.stripe = new Stripe(env.STRIPE_SECRET_KEY, {
        apiVersion: '2023-10-16' as any,
      })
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

    await this.unitOfWork.runInTransaction(async () => {
      // Idempotencia: Verificar si el evento ya fue procesado
      const existente = await this.webhookRepo.findById(event.id)
      if (existente) {
        logger.info(`[Stripe Webhook] Evento ignorado (ya procesado): ${event.id}`)
        return
      }

      await this.webhookRepo.create({
        id: event.id,
        tipo: event.type,
      })

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session
        const usuarioId = session.client_reference_id
        const customerId = session.customer as string
        const subscriptionId = session.subscription as string

        if (usuarioId && customerId && subscriptionId) {
          const [user, suscripcionActual] = await Promise.all([
            this.usuarioRepo.findById(usuarioId),
            this.suscripcionRepo.findByUsuarioId(usuarioId),
          ])
          if (user) {
            const yaEstaActiva =
              suscripcionActual?.estado === 'activa' &&
              suscripcionActual?.externalSubscriptionId === subscriptionId

            if (!yaEstaActiva) {
              await Promise.all([
                this.usuarioRepo.update(usuarioId, { esPremium: true }),
                this.suscripcionRepo.upsert(usuarioId, {
                  update: {
                    estado: 'activa',
                    externalCustomerId: customerId,
                    externalSubscriptionId: subscriptionId,
                  },
                  create: {
                    usuarioId,
                    estado: 'activa',
                    externalCustomerId: customerId,
                    externalSubscriptionId: subscriptionId,
                    proveedor: 'stripe',
                    plan: 'plus',
                  },
                }),
              ])
              logger.info(
                `[Stripe Webhook] Suscripción activada transaccionalmente para el usuario ${usuarioId}`
              )
            }
          }
        }
      } else if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: false })
            await this.suscripcionRepo.update(suscripcion.id, {
              estado: 'cancelada',
              externalSubscriptionId: null,
            })
            logger.info(
              `[Stripe Webhook] Suscripción cancelada para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      } else if (event.type === 'customer.subscription.updated') {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string
        const status = subscription.status

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            let estado = 'activa'
            let esPremium = true
            if (status === 'canceled' || status === 'unpaid') {
              estado = 'cancelada'
              esPremium = false
            } else if (status === 'past_due') {
              estado = 'impaga'
              // Gracia temporal: no quitamos el esPremium de inmediato
              esPremium = true
            }
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium })
            await this.suscripcionRepo.update(suscripcion.id, { estado })
            logger.info(
              `[Stripe Webhook] Suscripción actualizada a ${estado} para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      } else if (event.type === 'invoice.payment_failed') {
        const invoice = event.data.object as Stripe.Invoice
        const customerId = invoice.customer as string

        if (customerId) {
          const suscripcion = await this.suscripcionRepo.findByExternalCustomerId(customerId)
          if (suscripcion) {
            // Periodo de gracia: dejamos esPremium igual, pero marcamos suscripcion impaga transaccionalmente
            await this.usuarioRepo.update(suscripcion.usuarioId, { esPremium: true })
            await this.suscripcionRepo.update(suscripcion.id, { estado: 'impaga' })
            logger.info(
              `[Stripe Webhook] Pago fallido, suscripción impaga para el usuario ${suscripcion.usuarioId}`
            )
          }
        }
      }
    })
  }
}
