import { Router } from 'express'
import { container } from '../../infrastructure/container'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate } from '../middlewares/validate.middleware'
import { toggleRecordatorioSchema } from '../validations/schemas'

const router = Router()

router.use(authMiddleware)
router.get('/mis-recordatorios', container.recordatorioController.obtenerMisRecordatorios)
router.post('/toggle', validate(toggleRecordatorioSchema), container.recordatorioController.toggle)

export default router
