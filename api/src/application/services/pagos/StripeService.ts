import Stripe from 'stripe'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'

const stripeSecret = process.env.STRIPE_SECRET_KEY
if (!stripeSecret) throw new Error('STRIPE_SECRET_KEY is missing')

const stripe = new Stripe(stripeSecret, {
  apiVersion: '2023-10-16' as any,
})

export class StripeService {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}
  async crearCheckoutSession(usuarioId: string, email: string): Promise<string | null> {
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'subscription',
        customer_email: email,
        client_reference_id: usuarioId,
        line_items: [
          {
            price: process.env.STRIPE_PRICE_ID,
            quantity: 1,
          },
        ],
        success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/premium?success=true`,
        cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/premium?canceled=true`,
      })

      return session.url
    } catch (error) {
      console.error('[StripeService] Error creando checkout:', error)
      return null
    }
  }

  async procesarWebhook(firma: string, rawBody: Buffer): Promise<void> {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET no está configurado en las variables de entorno')
    }
    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(rawBody, firma, webhookSecret)
    } catch (err: any) {
      console.error(`Webhook Error: ${err.message}`)
      throw new Error('Firma de webhook inválida')
    }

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
            stripeSubscriptionId: subscriptionId 
          } as any)
          console.log(`[Stripe Webhook] Suscripción activada para el usuario ${usuarioId} (Evento: ${event.id})`)
        } else if (user) {
          console.log(`[Stripe Webhook] El usuario ${usuarioId} ya era PREMIUM (Evento: ${event.id})`)
        }
      }
    } else if (event.type === 'customer.subscription.deleted' || event.type === 'invoice.payment_failed') {
      const subscription = event.data.object as Stripe.Subscription | Stripe.Invoice
      const customerId = subscription.customer as string

      if (customerId) {
        // En un caso real tendríamos un repo method findByStripeCustomerId
        // pero podemos buscarlo y actualizar
        const { prisma } = await import('../../infrastructure/database/prisma/client')
        const row = await prisma.usuario.findFirst({ where: { stripeCustomerId: customerId } })
        if (row) {
           await this.usuarioRepo.update(row.id, { 
             isPlus: false, 
             stripeSubscriptionId: undefined 
           } as any)
           console.log(`[Stripe Webhook] Suscripción cancelada para el usuario ${row.id}`)
        }
      }
    }
  }
}
