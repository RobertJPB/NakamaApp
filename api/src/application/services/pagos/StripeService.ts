import Stripe from 'stripe'

// Inicializamos Stripe con una clave ficticia o de test, en producción esto debe venir de process.env.STRIPE_SECRET_KEY
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock_12345', {
  apiVersion: '2023-10-16' as any,
})

export class StripeService {
  async crearCheckoutSession(usuarioId: string, email: string): Promise<string | null> {
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'subscription',
        customer_email: email,
        client_reference_id: usuarioId,
        line_items: [
          {
            price: process.env.STRIPE_PRICE_ID || 'price_mock_9999',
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
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_mock'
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
        // En producción: inyectar el repositorio para actualizar la BD
        // await prisma.usuario.update({
        //   where: { id: usuarioId },
        //   data: { rol: 'PREMIUM', stripeCustomerId: customerId, stripeSubscriptionId: subscriptionId }
        // })
        console.log(`[Stripe Webhook] Suscripción activada para el usuario ${usuarioId}`)
      }
    }
  }
}
