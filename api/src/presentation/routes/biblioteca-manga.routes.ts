import { Router } from 'express'
import { BibliotecaMangaController } from '../controllers/BibliotecaMangaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate, emptySchema } from '../middlewares/validate.middleware'
import { bibliotecaMangaSchema, actualizarBibliotecaMangaSchema } from '../validations/schemas'

const router = Router()
const ctrl = new BibliotecaMangaController()

router.get('/:usuarioId', ctrl.getLista)
router.get('/:usuarioId/stats', ctrl.getStats)
router.post('/', authMiddleware, validate(bibliotecaMangaSchema), ctrl.agregar)
router.put('/:mangaId', authMiddleware, validate(actualizarBibliotecaMangaSchema), ctrl.actualizar)
router.delete('/:mangaId', authMiddleware, validate(emptySchema), ctrl.eliminar)
router.post('/:mangaId/favorito', authMiddleware, validate(emptySchema), ctrl.toggleFavorito)

export default router
