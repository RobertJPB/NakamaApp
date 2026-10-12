import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ComunidadController } from '../controllers/ComunidadController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  crearComunidadSchema,
  unirseComunidadSchema,
  responderSolicitudSchema,
  postFeedSchema,
  paramsIdSchema,
  paramsComunidadPubSchema,
  paramsComunidadMiembroSchema,
  paramsDeletePubSchema,
  votarEncuestaSchema,
  editarPubSchema,
  cambiarRolSchema,
  expulsarMiembroSchema,
  comentarioSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new ComunidadController(
  container.listarComunidades,
  container.obtenerDetalleComunidad,
  container.crearComunidad,
  container.editarComunidad,
  container.eliminarComunidad,
  container.unirseComunidad,
  container.salirComunidad,
  container.buscarComunidades,
  container.listarPublicacionesComunidadDirecto,
  container.crearPublicacionComunidad,
  container.eliminarPublicacionComunidad,
  container.editarPublicacionComunidad,
  container.votarEncuestaComunidad,
  container.listarMiembrosComunidad,
  container.expulsarMiembro,
  container.cambiarRolMiembro,
  container.comentarPublicacionComunidad,
  container.listarSolicitudes,
  container.responderSolicitud,
  container.obtenerEstadoMembresia
)

router.get('/', ctrl.listar)
router.get('/buscar', ctrl.buscar)
router.post('/', authMiddleware, validate(crearComunidadSchema), ctrl.crear)
router.delete(
  '/publicaciones/:pubId',
  authMiddleware,
  validateParams(paramsDeletePubSchema),
  ctrl.eliminarPublicacion
)
router.put(
  '/publicaciones/:pubId',
  authMiddleware,
  validateParams(paramsDeletePubSchema),
  validate(editarPubSchema),
  ctrl.editarPublicacion
)
router.post('/votar-encuesta', authMiddleware, validate(votarEncuestaSchema), ctrl.votarEncuesta)

// Rutas dinámicas con :id deben ir debajo
router.get('/:id', validateParams(paramsIdSchema), ctrl.detalle)
router.get(
  '/:id/estado-membresia',
  authOpcional,
  validateParams(paramsIdSchema),
  ctrl.obtenerEstadoMembresia
)
router.get('/:id/publicaciones', authOpcional, validateParams(paramsIdSchema), ctrl.publicaciones)
router.put(
  '/:id',
  authMiddleware,
  validateParams(paramsIdSchema),
  validate(crearComunidadSchema),
  ctrl.editar
)
router.delete('/:id', authMiddleware, validateParams(paramsIdSchema), ctrl.eliminar)
router.post(
  '/:id/unirse',
  authMiddleware,
  validateParams(paramsIdSchema),
  validate(unirseComunidadSchema),
  ctrl.unirse
)
router.post('/:id/salir', authMiddleware, validateParams(paramsIdSchema), ctrl.salir)
router.get(
  '/:id/solicitudes',
  authMiddleware,
  validateParams(paramsIdSchema),
  ctrl.listarSolicitudes
)
router.post(
  '/:id/solicitudes/responder',
  authMiddleware,
  validateParams(paramsIdSchema),
  validate(responderSolicitudSchema),
  ctrl.responderSolicitud
)
router.post(
  '/:id/publicar',
  authMiddleware,
  validateParams(paramsIdSchema),
  validate(postFeedSchema),
  ctrl.publicar
)
router.get('/:id/miembros', validateParams(paramsIdSchema), ctrl.listarMiembros)
router.delete(
  '/:id/miembros/:usuarioId',
  authMiddleware,
  validateParams(paramsComunidadMiembroSchema),
  validate(expulsarMiembroSchema),
  ctrl.expulsarMiembro
)
router.patch(
  '/:id/miembros/:usuarioId/rol',
  authMiddleware,
  validateParams(paramsComunidadMiembroSchema),
  validate(cambiarRolSchema),
  ctrl.cambiarRol
)
router.post(
  '/:id/publicaciones/:pubId/comentar',
  authMiddleware,
  validateParams(paramsComunidadPubSchema),
  validate(comentarioSchema),
  ctrl.comentar
)
router.post(
  '/:id/publicaciones/:pubId/like',
  authMiddleware,
  validateParams(paramsComunidadPubSchema),
  ctrl.likePublicacion
)

export default router
