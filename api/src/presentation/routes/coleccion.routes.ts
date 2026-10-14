import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ColeccionController } from '../controllers/ColeccionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  coleccionSchema,
  coleccionAnimeSchema,
  paramsIdSchema,
  paramsColeccionAnimeParamsSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new ColeccionController(
  container.obtenerColeccionesEditoriales,
  container.obtenerColeccionesPorUsuario,
  container.buscarColecciones,
  container.obtenerDetalleColeccion,
  container.crearColeccion,
  container.editarColeccion,
  container.eliminarColeccion,
  container.agregarAnimeColeccion,
  container.quitarAnimeColeccion
)

router.get('/editoriales', ctrl.editoriales)
router.get('/usuario/:usuarioId', ctrl.porUsuario)
router.get('/buscar', ctrl.buscar)
router.get('/:id', validateParams(paramsIdSchema), ctrl.detalle)

router.post('/', authMiddleware, limiterWrite, validate(coleccionSchema), ctrl.crear)
router.put(
  '/:id',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(coleccionSchema),
  ctrl.editar
)
router.delete('/:id', authMiddleware, limiterWrite, validateParams(paramsIdSchema), ctrl.eliminar)
router.post(
  '/:id/animes',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(coleccionAnimeSchema),
  ctrl.agregarAnime
)
router.delete(
  '/:id/animes/:animeId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsColeccionAnimeParamsSchema),
  ctrl.quitarAnime
)

export default router
