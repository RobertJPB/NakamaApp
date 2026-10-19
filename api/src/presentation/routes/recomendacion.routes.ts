import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { RecomendacionController } from '../controllers/RecomendacionController'
import { validateParams } from '../middlewares/validate.middleware'
import { paramsRecomendacionUsuarioSchema } from '../validations/schemas'

const router = Router()
const controller = new RecomendacionController(container.obtenerRecomendaciones)

router.get(
  '/usuario/:usuarioId',
  validateParams(paramsRecomendacionUsuarioSchema),
  controller.obtenerRecomendaciones
)

export default router
