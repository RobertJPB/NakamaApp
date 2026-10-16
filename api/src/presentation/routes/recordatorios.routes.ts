import { Router } from 'express'
import { RecordatorioController } from '../controllers/RecordatorioController'
import { container } from '../../infrastructure/container'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate } from '../middlewares/validate.middleware'
import { toggleRecordatorioSchema } from '../validations/schemas'

const router = Router()
const recordatorioController = new RecordatorioController(
  container.obtenerRecordatoriosUsuario,
  container.toggleRecordatorio
)

router.use(authMiddleware)
router.get('/mis-recordatorios', recordatorioController.obtenerMisRecordatorios)
router.post(
  '/toggle',
  limiterWrite,
  validate(toggleRecordatorioSchema),
  recordatorioController.toggle
)

export default router
