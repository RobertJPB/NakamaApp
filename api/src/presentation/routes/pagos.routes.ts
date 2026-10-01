import { validate, emptySchema } from '../middlewares/validate.middleware'
import { Router } from 'express'
import express from 'express'
import { PagosController } from '../controllers/PagosController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const router = Router()
const ctrl = new PagosController()

// Endpoint para crear sesión de pago
router.post('/checkout', authMiddleware, validate(emptySchema), ctrl.crearCheckout)

export default router
