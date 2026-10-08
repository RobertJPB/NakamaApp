import { Router } from 'express'
import { RecordatorioController } from '../controllers/RecordatorioController'
import { recordatorioRepo } from '../../infrastructure/container/repositories'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate } from '../middlewares/validate.middleware'
import { toggleRecordatorioSchema } from '../validations/schemas'

const router = Router()
const recordatorioController = new RecordatorioController(recordatorioRepo)

router.use(authMiddleware)
router.get('/mis-recordatorios', recordatorioController.obtenerMisRecordatorios)
router.post('/toggle', validate(toggleRecordatorioSchema), recordatorioController.toggle)

export default router
