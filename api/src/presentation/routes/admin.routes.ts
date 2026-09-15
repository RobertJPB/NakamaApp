import { Router } from 'express'
import { authMiddleware, requireAdmin } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { AdminMerchController } from '../controllers/AdminMerchController'

const router = Router()
const merchCtrl = new AdminMerchController()

// Rutas de administración
// Todas protegidas por autenticación y el rol ADMIN
router.use(authMiddleware)
router.use(requireAdmin)

// --- Merchandising ---
router.get('/merchandising', merchCtrl.list)
router.post('/merchandising', merchCtrl.create)
router.put('/merchandising/:id', merchCtrl.update)
router.delete('/merchandising/:id', merchCtrl.delete)

export default router
