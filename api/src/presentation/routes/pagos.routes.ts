import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { PagosController } from '../controllers/PagosController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate } from '../middlewares/validate.middleware'
import { checkoutSchema } from '../validations/schemas'

const router = Router()
const ctrl = new PagosController(container.crearCheckoutSession, container.stripeService)

// Endpoint para crear sesión de pago (protegido contra abuso y spam de Stripe)
router.post('/checkout', authMiddleware, limiterWrite, validate(checkoutSchema), ctrl.crearCheckout)

export default router
