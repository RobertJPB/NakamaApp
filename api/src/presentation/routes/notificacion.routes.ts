import { validate, emptySchema } from '../middlewares/validate.middleware'
import { Router } from 'express'
import { NotificacionController } from '../controllers/NotificacionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const router = Router()
const ctrl = new NotificacionController()

router.get('/', authMiddleware, ctrl.listar)
router.put('/leer-todo', authMiddleware, validate(emptySchema), ctrl.marcarTodasLeidas)
router.put('/:id/leer', authMiddleware, validate(emptySchema), ctrl.marcarLeida)

export default router
