import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { BibliotecaMangaController } from '../controllers/BibliotecaMangaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  bibliotecaMangaSchema,
  actualizarBibliotecaMangaSchema,
  paramsMangaIdSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new BibliotecaMangaController(container.listaMangaDataService)

router.get('/:usuarioId', ctrl.getLista)
router.get('/:usuarioId/stats', ctrl.getStats)
router.post('/', authMiddleware, validate(bibliotecaMangaSchema), ctrl.agregar)
router.put(
  '/:mangaId',
  authMiddleware,
  validateParams(paramsMangaIdSchema),
  validate(actualizarBibliotecaMangaSchema),
  ctrl.actualizar
)
router.delete('/:mangaId', authMiddleware, validateParams(paramsMangaIdSchema), ctrl.eliminar)
router.post(
  '/:mangaId/favorito',
  authMiddleware,
  validateParams(paramsMangaIdSchema),
  ctrl.toggleFavorito
)

export default router
