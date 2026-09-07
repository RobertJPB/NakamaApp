import { Router } from 'express'
import { BibliotecaMangaController } from '../controllers/BibliotecaMangaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

const router = Router()
const ctrl = new BibliotecaMangaController()

router.get('/:usuarioId', ctrl.getLista)
router.get('/:usuarioId/stats', ctrl.getStats)
router.post('/', authMiddleware, ctrl.agregar)
router.put('/:mangaId', authMiddleware, ctrl.actualizar)
router.delete('/:mangaId', authMiddleware, ctrl.eliminar)
router.post('/:mangaId/favorito', authMiddleware, ctrl.toggleFavorito)

export default router
