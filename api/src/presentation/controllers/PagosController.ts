import { logger } from '../../utils/logger'
import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { IStripeService } from '../../domain/services/IStripeService'
import { CrearCheckoutSession } from '../../application/usecases/pagos/CrearCheckoutSession'

export class PagosController {
  constructor(
    private readonly crearCheckoutSession: CrearCheckoutSession,
    private readonly stripeService: IStripeService
  ) {}

  crearCheckout = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) {
        throw new DomainError('No autenticado', 401)
      }

      const url = await this.crearCheckoutSession.execute(req.userId)
      res.json({ url })
    } catch (error) {
      next(error)
    }
  }

  webhook = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const signature = req.headers['stripe-signature'] as string
      // Necesitamos el body sin procesar (raw) para que stripe verifique la firma
      await this.stripeService.procesarWebhook(signature, req.body as Buffer)
      res.json({ received: true })
    } catch (error: unknown) {
      logger.error({ err: error }, 'Webhook error:')
      res
        .status(400)
        .send(
          `Webhook Error: ${error instanceof Error ? error.message : String(error)}`
        )
    }
  }
}
