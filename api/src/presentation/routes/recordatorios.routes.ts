import { validate, emptySchema } from '../middlewares/validate.middleware'
import { Router } from 'express'
import { container } from '../../infrastructure/container'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const router = Router()

router.use(authMiddleware)
router.get('/mis-recordatorios', container.recordatorioController.obtenerMisRecordatorios)
router.post('/toggle', validate(emptySchema), container.recordatorioController.toggle)

export default router
