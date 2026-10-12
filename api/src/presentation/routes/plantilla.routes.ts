import { Router } from 'express'
import { PlantillaController } from '../controllers/PlantillaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { container } from '../../infrastructure/container'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { plantillaSchema, paramsIdSchema } from '../validations/schemas'

const router = Router()
const ctrl = new PlantillaController(
  container.listarPlantillas,
  container.crearPlantilla,
  container.eliminarPlantilla
)

router.get('/', ctrl.listar)
router.post('/', authMiddleware, validate(plantillaSchema), ctrl.crear)
router.delete('/:id', authMiddleware, validateParams(paramsIdSchema), ctrl.eliminar)

export default router
