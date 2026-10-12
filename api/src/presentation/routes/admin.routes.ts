import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { authMiddleware, requireAdmin } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { AdminMerchController } from '../controllers/AdminMerchController'

const router = Router()
const merchCtrl = new AdminMerchController(
  container.adminListarMerch,
  container.adminCrearMerch,
  container.adminActualizarMerch,
  container.adminEliminarMerch
)

// Rutas de administración
// Todas protegidas por autenticación y el rol ADMIN
router.use(authMiddleware)
router.use(requireAdmin)

import { validate, validateParams } from '../middlewares/validate.middleware'
import { adminMerchandisingSchema, paramsIdSchema } from '../validations/schemas'

// --- Merchandising ---
router.get('/merchandising', merchCtrl.list)
router.post('/merchandising', validate(adminMerchandisingSchema), merchCtrl.create)
router.put(
  '/merchandising/:id',
  validateParams(paramsIdSchema),
  validate(adminMerchandisingSchema),
  merchCtrl.update
)
router.delete('/merchandising/:id', validateParams(paramsIdSchema), merchCtrl.delete)

export default router
