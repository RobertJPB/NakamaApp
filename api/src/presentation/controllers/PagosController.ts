import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { StripeService } from '../../application/services/pagos/StripeService'
import { AppError } from '../middlewares/error.middleware'
import { container } from '../../infrastructure/container'

const stripeService = new StripeService()

export class PagosController {
  crearCheckout = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId || !req.userEmail) {
        throw new AppError('No autenticado', 401)
      }

      const url = await stripeService.crearCheckoutSession(req.userId, req.userEmail)
      if (!url) throw new AppError('No se pudo crear la sesión de pago', 500)

      res.json({ url })
    } catch (error) {
      next(error)
    }
  }

  webhook = async (req: any, res: Response, next: NextFunction) => {
    try {
      const signature = req.headers['stripe-signature'] as string
      // Necesitamos el body sin procesar (raw) para que stripe verifique la firma
      await stripeService.procesarWebhook(signature, req.body)
      res.json({ received: true })
    } catch (error: any) {
      console.error('Webhook error:', error.message)
      res.status(400).send(`Webhook Error: ${error.message}`)
    }
  }
}
