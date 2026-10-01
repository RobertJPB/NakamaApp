import { Router } from 'express'
import { authMiddleware, requireAdmin } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { AdminMerchController } from '../controllers/AdminMerchController'

const router = Router()
const merchCtrl = new AdminMerchController()

// Rutas de administración
// Todas protegidas por autenticación y el rol ADMIN
router.use(authMiddleware)
router.use(requireAdmin)

import { validate, emptySchema } from '../middlewares/validate.middleware'
import { adminMerchandisingSchema } from '../validations/schemas'

// --- Merchandising ---
router.get('/merchandising', validate(emptySchema), merchCtrl.list)
router.post('/merchandising', validate(adminMerchandisingSchema), merchCtrl.create)
router.put('/merchandising/:id', validate(adminMerchandisingSchema), merchCtrl.update)
router.delete('/merchandising/:id', validate(emptySchema), merchCtrl.delete)

export default router
