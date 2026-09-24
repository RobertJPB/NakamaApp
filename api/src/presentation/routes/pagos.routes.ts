import { Router } from 'express'
import express from 'express'
import { PagosController } from '../controllers/PagosController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const router = Router()
const ctrl = new PagosController()

// Endpoint para crear sesión de pago
router.post('/checkout', authMiddleware, ctrl.crearCheckout)

// Webhook de Stripe (debe usar raw express.raw() para que la firma funcione, usualmente se configura en app.ts)
// pero lo exportaremos aquí
router.post('/webhook', express.raw({ type: 'application/json' }), ctrl.webhook)

export default router
