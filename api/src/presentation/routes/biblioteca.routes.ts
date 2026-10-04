import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { BibliotecaController } from '../controllers/BibliotecaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  bibliotecaSchema,
  actualizarBibliotecaSchema,
  paramsUsuarioIdSchema,
  paramsColumnaIdSchema,
  paramsAnimeIdSchema,
  crearColumnaSchema,
  aceptarInviteSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new BibliotecaController(container.obtenerListaBiblioteca, container.obtenerColumnasBiblioteca, container.guardarColumnaBiblioteca, container.quitarColumnaGuardada, container.generarInviteColumna, container.aceptarInviteColumna, container.crearColumnaBiblioteca, container.actualizarColumnaBiblioteca, container.eliminarColumnaBiblioteca, container.verificarColaborador, container.obtenerDetalleAnime, container.agregarALista, container.animeDataService, container.animeCache, container.logrosUseCases, container.eliminarDeLista, container.toggleFavoritoBiblioteca)

router.get('/:usuarioId', validateParams(paramsUsuarioIdSchema), ctrl.getLista)
router.get('/:usuarioId/stats', validateParams(paramsUsuarioIdSchema), ctrl.getStats)
router.get('/:usuarioId/columnas', validateParams(paramsUsuarioIdSchema), ctrl.getColumnas)
router.post('/columnas', authMiddleware, validate(crearColumnaSchema), ctrl.crearColumna)
router.put(
  '/columnas/:columnaId',
  authMiddleware,
  validateParams(paramsColumnaIdSchema),
  ctrl.actualizarColumna
)
router.delete(
  '/columnas/:columnaId',
  authMiddleware,
  validateParams(paramsColumnaIdSchema),
  ctrl.eliminarColumna
)
router.post(
  '/columnas/:columnaId/guardar',
  authMiddleware,
  validateParams(paramsColumnaIdSchema),
  ctrl.guardarColumna
)
router.delete(
  '/columnas/:columnaId/guardar',
  authMiddleware,
  validateParams(paramsColumnaIdSchema),
  ctrl.quitarColumnaGuardada
)
router.post('/', authMiddleware, validate(bibliotecaSchema), ctrl.agregar)
router.put(
  '/:animeId',
  authMiddleware,
  validateParams(paramsAnimeIdSchema),
  validate(actualizarBibliotecaSchema),
  ctrl.actualizar
)
router.delete('/:animeId', authMiddleware, validateParams(paramsAnimeIdSchema), ctrl.eliminar)
router.post(
  '/:animeId/favorito',
  authMiddleware,
  validateParams(paramsAnimeIdSchema),
  ctrl.toggleFavorito
)
router.post(
  '/invitar/:columnaId',
  authMiddleware,
  validateParams(paramsColumnaIdSchema),
  ctrl.generarInvite
)
router.post('/aceptar', authMiddleware, validate(aceptarInviteSchema), ctrl.aceptarInvite)

export default router
