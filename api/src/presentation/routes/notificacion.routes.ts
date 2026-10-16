import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { NotificacionController } from '../controllers/NotificacionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { emptySchema, paramsIdSchema } from '../validations/schemas'

const router = Router()
const ctrl = new NotificacionController(
  container.listarNotificaciones,
  container.marcarTodasLeidas,
  container.marcarLeida
)

router.get('/', authMiddleware, ctrl.listar)
router.put(
  '/leer-todo',
  authMiddleware,
  limiterWrite,
  validate(emptySchema),
  ctrl.marcarTodasLeidas
)
router.put(
  '/:id/leer',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  ctrl.marcarLeida
)

export default router
