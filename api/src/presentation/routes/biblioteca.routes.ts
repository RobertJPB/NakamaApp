import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { BibliotecaController } from '../controllers/BibliotecaController'
import { BibliotecaColumnaController } from '../controllers/BibliotecaColumnaController'
import { ListasComunidadController } from '../controllers/ListasComunidadController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { requireTermsAccepted } from '../middlewares/requireTermsAccepted.middleware'
import {
  bibliotecaSchema,
  actualizarBibliotecaSchema,
  paramsUsuarioIdSchema,
  paramsColumnaIdSchema,
  paramsAnimeIdSchema,
  crearColumnaSchema,
  actualizarColumnaSchema,
  aceptarInviteSchema,
} from '../validations/schemas'

const router = Router()

const ctrl = new BibliotecaController(
  container.obtenerListaBiblioteca,
  container.toggleFavoritoBiblioteca,
  container.verificarColaborador,
  container.agregarALista,
  container.eliminarDeLista,
  container.obtenerDetalleAnime
)

const columnaCtrl = new BibliotecaColumnaController(
  container.obtenerColumnasBiblioteca,
  container.guardarColumnaBiblioteca,
  container.quitarColumnaGuardada,
  container.generarInviteColumna,
  container.aceptarInviteColumna,
  container.crearColumnaBiblioteca,
  container.actualizarColumnaBiblioteca,
  container.eliminarColumnaBiblioteca
)

const comunidadCtrl = new ListasComunidadController(
  container.listarListasComunidad,
  container.obtenerListaPublica
)

// Listas públicas de otros usuarios (antes de '/:usuarioId' para no confundir las rutas)
router.get('/comunidad/listas', authOpcional, comunidadCtrl.listar)
router.get(
  '/listas/:columnaId',
  authOpcional,
  validateParams(paramsColumnaIdSchema),
  comunidadCtrl.detalle
)
router.get('/:usuarioId', validateParams(paramsUsuarioIdSchema), ctrl.getLista)
router.get('/:usuarioId/stats', validateParams(paramsUsuarioIdSchema), ctrl.getStats)
router.get('/:usuarioId/columnas', validateParams(paramsUsuarioIdSchema), columnaCtrl.getColumnas)
router.post(
  '/columnas',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validate(crearColumnaSchema),
  columnaCtrl.crearColumna
)
router.put(
  '/columnas/:columnaId',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsColumnaIdSchema),
  validate(actualizarColumnaSchema),
  columnaCtrl.actualizarColumna
)
router.delete(
  '/columnas/:columnaId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsColumnaIdSchema),
  columnaCtrl.eliminarColumna
)
router.post(
  '/columnas/:columnaId/guardar',
  authMiddleware,
  limiterWrite,
  validateParams(paramsColumnaIdSchema),
  columnaCtrl.guardarColumna
)
router.delete(
  '/columnas/:columnaId/guardar',
  authMiddleware,
  limiterWrite,
  validateParams(paramsColumnaIdSchema),
  columnaCtrl.quitarColumnaGuardada
)
router.post(
  '/',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validate(bibliotecaSchema),
  ctrl.agregar
)
router.put(
  '/:animeId',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsAnimeIdSchema),
  validate(actualizarBibliotecaSchema),
  ctrl.actualizar
)
router.delete(
  '/:animeId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsAnimeIdSchema),
  ctrl.eliminar
)
router.post(
  '/:animeId/favorito',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsAnimeIdSchema),
  ctrl.toggleFavorito
)
router.post(
  '/invitar/:columnaId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsColumnaIdSchema),
  columnaCtrl.generarInvite
)
router.post(
  '/aceptar',
  authMiddleware,
  limiterWrite,
  validate(aceptarInviteSchema),
  columnaCtrl.aceptarInvite
)

export default router
