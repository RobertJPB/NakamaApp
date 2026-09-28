import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { StripeService } from '../../application/services/pagos/StripeService'
import { AppError } from '../../domain/errors/AppError'
import { container } from '../../infrastructure/container'

const stripeService = new StripeService(container.usuarioRepo)

export class PagosController {
  crearCheckout = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) {
        throw new AppError('No autenticado', 401)
      }

      const usuario = await container.usuarioRepo.findById(req.userId)
      if (!usuario || !usuario.email) throw new AppError('Usuario no encontrado', 404)

      const url = await stripeService.crearCheckoutSession(req.userId, usuario.email)
      if (!url) throw new AppError('No se pudo crear la sesión de pago', 500)

      res.json({ url })
    } catch (error) {
      next(error)
    }
  }

  webhook = async (req: any, res: Response, _next: NextFunction) => {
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
