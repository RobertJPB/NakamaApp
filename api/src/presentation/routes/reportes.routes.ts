import { Router } from 'express'
import { ReporteController } from '../controllers/ReporteController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { isModOrAdmin } from '../../infrastructure/auth/RoleMiddleware'

const router = Router()
const ctrl = new ReporteController()

// Endpoints para reportes
router.post('/', authMiddleware, ctrl.crear)

// Endpoints para administración
router.get('/', authMiddleware, isModOrAdmin, ctrl.listar)
router.put('/:id', authMiddleware, isModOrAdmin, ctrl.resolver)

export default router
