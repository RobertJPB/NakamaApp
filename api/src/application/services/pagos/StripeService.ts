import { logger } from '../../../utils/logger'
import Stripe from 'stripe'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { env } from '../../../config/env'

import { IStripeService } from '../../../domain/services/IStripeService'

export class StripeService implements IStripeService {
  private stripe: Stripe | null = null
  private processedEvents = new Set<string>()

  constructor(private readonly usuarioRepo: IUsuarioRepository) {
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
      // Hay una suscripción que cancelar pero no podemos hacerlo: seguiría el cobro.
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
    } catch (err: any) {
      logger.error({ err }, 'Webhook Error')
      throw new Error('Firma de webhook inválida')
    }

    if (this.processedEvents.has(event.id)) {
      logger.info(`[Stripe Webhook] Evento ignorado (ya procesado): ${event.id}`)
      return
    }
    this.processedEvents.add(event.id)

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const usuarioId = session.client_reference_id
      const customerId = session.customer as string
      const subscriptionId = session.subscription as string

      if (usuarioId) {
        const user = await this.usuarioRepo.findById(usuarioId)
        if (user && !user.isPlus) {
          await this.usuarioRepo.update(usuarioId, {
            isPlus: true,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
          })
          logger.info(
            `[Stripe Webhook] Suscripción activada para el usuario ${usuarioId} (Evento: ${event.id})`
          )
        } else if (user) {
          logger.info(
            `[Stripe Webhook] El usuario ${usuarioId} ya era PREMIUM (Evento: ${event.id})`
          )
        }
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription
      const customerId = subscription.customer as string

      if (customerId) {
        const user = await this.usuarioRepo.findByStripeCustomerId(customerId)
        if (user) {
          await this.usuarioRepo.update(user.id, {
            isPlus: false,
            stripeSubscriptionId: undefined,
          })
          logger.info(`[Stripe Webhook] Suscripción cancelada para el usuario ${user.id}`)
        }
      }
    }
  }
}
