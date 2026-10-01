import { Router } from 'express'
import { PlantillaController } from '../controllers/PlantillaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { container } from '../../infrastructure/container'
import { validate, emptySchema } from '../middlewares/validate.middleware'
import { plantillaSchema } from '../validations/schemas'

const router = Router()
const ctrl = new PlantillaController(container.plantillaRepo)

router.get('/', validate(emptySchema), ctrl.listar)
router.post('/', authMiddleware, validate(plantillaSchema), ctrl.crear)
router.delete('/:id', authMiddleware, validate(emptySchema), ctrl.eliminar)

export default router
