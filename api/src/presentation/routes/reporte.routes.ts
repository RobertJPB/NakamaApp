import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ReporteController } from '../controllers/ReporteController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { isModOrAdmin } from '../../infrastructure/auth/RoleMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { reporteSchema, paramsIdSchema, emptySchema } from '../validations/schemas'

const router = Router()
const ctrl = new ReporteController(
  container.crearReporte,
  container.listarReportes,
  container.resolverReporte
)

// Cualquier usuario autenticado puede reportar
router.post('/', authMiddleware, limiterWrite, validate(reporteSchema), ctrl.crear)

// Solo ADMIN / MOD pueden listar y resolver
router.get('/', authMiddleware, isModOrAdmin, ctrl.listar)
router.put(
  '/:id',
  authMiddleware,
  isModOrAdmin,
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(emptySchema),
  ctrl.resolver
)

export default router
