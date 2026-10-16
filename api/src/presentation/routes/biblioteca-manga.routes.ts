import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { BibliotecaMangaController } from '../controllers/BibliotecaMangaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  bibliotecaMangaSchema,
  actualizarBibliotecaMangaSchema,
  paramsMangaIdSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new BibliotecaMangaController(
  container.obtenerListaManga,
  container.obtenerStatsManga,
  container.agregarMangaALista,
  container.actualizarMangaEnLista,
  container.eliminarMangaDeLista,
  container.toggleFavoritoManga
)

router.get('/:usuarioId', ctrl.getLista)
router.get('/:usuarioId/stats', ctrl.getStats)

router.post('/', authMiddleware, limiterWrite, validate(bibliotecaMangaSchema), ctrl.agregar)
router.put(
  '/:mangaId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsMangaIdSchema),
  validate(actualizarBibliotecaMangaSchema),
  ctrl.actualizar
)
router.delete(
  '/:mangaId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsMangaIdSchema),
  ctrl.eliminar
)
router.post(
  '/:mangaId/favorito',
  authMiddleware,
  limiterWrite,
  validateParams(paramsMangaIdSchema),
  ctrl.toggleFavorito
)

export default router
