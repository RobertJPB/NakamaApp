import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ResenaController } from '../controllers/ResenaController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { limiterWrite } from '../middlewares/rateLimit'
import {
  crearResenaSchema,
  paramsPersonajeIdSchema,
  crearResenaPersonajeSchema,
  paramsIdSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new ResenaController(
  container.obtenerResenasRecientes,
  container.buscarResenas,
  container.obtenerResenasPorAnime,
  container.obtenerResenasPorUsuario,
  container.crearResena,
  container.crearResenaPersonaje,
  container.editarResena,
  container.eliminarResena,
  container.toggleLikeResena
)

import { requireFeature } from '../middlewares/featureFlag.middleware'
import { requireTermsAccepted } from '../middlewares/requireTermsAccepted.middleware'

router.get('/recientes', ctrl.recientes)
router.get('/buscar', ctrl.buscar)
router.get('/anime/:animeId', authOpcional, ctrl.porAnime)
router.get('/usuario/:usuarioId', authOpcional, ctrl.porUsuario)
router.post(
  '/',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('RESENAS'),
  limiterWrite,
  validate(crearResenaSchema),
  ctrl.crear
)
router.post(
  '/personaje/:personajeId',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('RESENAS'),
  limiterWrite,
  validateParams(paramsPersonajeIdSchema),
  validate(crearResenaPersonajeSchema),
  ctrl.crearPersonaje
)
router.put(
  '/:id',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('RESENAS'),
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(crearResenaSchema),
  ctrl.editar
)
router.delete('/:id', authMiddleware, limiterWrite, validateParams(paramsIdSchema), ctrl.eliminar)
router.post(
  '/:id/like',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsIdSchema),
  ctrl.toggleLike
)

export default router
