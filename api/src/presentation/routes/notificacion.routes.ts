import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { NotificacionController } from '../controllers/NotificacionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { emptySchema, paramsIdSchema } from '../validations/schemas'

const router = Router()
const ctrl = new NotificacionController(
  container.usuarioDataService,
  container.listarNotificaciones,
  container.marcarTodasLeidas,
  container.marcarLeida
)

router.get('/', authMiddleware, ctrl.listar)
router.put('/leer-todo', authMiddleware, validate(emptySchema), ctrl.marcarTodasLeidas)
router.put('/:id/leer', authMiddleware, validateParams(paramsIdSchema), ctrl.marcarLeida)

export default router
