import { logger } from '../../utils/logger'
import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { StripeService } from '../../application/services/pagos/StripeService'
import { DomainError } from '../../domain/errors/DomainError'
import { IUsuarioRepository } from '../../domain/repositories/IUsuarioRepository'

import { IStripeService } from '../../domain/services/IStripeService'

export class PagosController {
  constructor(
    private usuarioDataService: IUsuarioRepository,
    private stripeService: IStripeService
  ) {}

  crearCheckout = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) {
        throw new DomainError('No autenticado', 401)
      }

      const usuario = await this.usuarioDataService.findById(req.userId)
      if (!usuario || !usuario.email) throw new DomainError('Usuario no encontrado', 404)

      const url = await this.stripeService.crearCheckoutSession(req.userId, usuario.email)
      if (!url) throw new DomainError('No se pudo crear la sesión de pago', 500)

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
          `Webhook Error: ${error instanceof Error ? (error instanceof Error ? error.message : String(error)) : String(error)}`
        )
    }
  }
}
