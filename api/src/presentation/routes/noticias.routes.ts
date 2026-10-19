import { Router } from 'express'
import { NoticiasController } from '../controllers/NoticiasController'
import { container } from '../../infrastructure/container'
import { validateQuery } from '../middlewares/validate.middleware'
import { noticiasQuerySchema, noticiasProxyImageQuerySchema } from '../validations/schemas'

const router = Router()
const controller = new NoticiasController(
  container.obtenerNoticiasRecientes,
  container.obtenerNoticiasPopulares
)

router.get('/', validateQuery(noticiasQuerySchema), (req, res) => controller.getNoticias(req, res))
router.get('/popular', (req, res) => controller.getPopular(req, res))
router.get('/proxy-image', validateQuery(noticiasProxyImageQuerySchema), (req, res, next) =>
  controller.proxyImage(req, res, next)
)

export default router
