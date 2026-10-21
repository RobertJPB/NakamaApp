import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ComunidadController } from '../controllers/ComunidadController'
import { ComunidadMembresiaController } from '../controllers/ComunidadMembresiaController'
import { ComunidadPublicacionController } from '../controllers/ComunidadPublicacionController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { requireFeature } from '../middlewares/featureFlag.middleware'
import { requireTermsAccepted } from '../middlewares/requireTermsAccepted.middleware'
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
  container.buscarComunidades
)

const miembroCtrl = new ComunidadMembresiaController(
  container.unirseComunidad,
  container.salirComunidad,
  container.listarMiembrosComunidad,
  container.expulsarMiembro,
  container.cambiarRolMiembro,
  container.listarSolicitudes,
  container.responderSolicitud,
  container.obtenerEstadoMembresia
)

const pubCtrl = new ComunidadPublicacionController(
  container.listarPublicacionesComunidadDirecto,
  container.crearPublicacionComunidad,
  container.eliminarPublicacionComunidad,
  container.editarPublicacionComunidad,
  container.votarEncuestaComunidad,
  container.comentarPublicacionComunidad
)

router.get('/', ctrl.listar)
router.get('/buscar', ctrl.buscar)
router.post(
  '/',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('COMUNIDADES'),
  limiterWrite,
  validate(crearComunidadSchema),
  ctrl.crear
)
router.delete(
  '/publicaciones/:pubId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsDeletePubSchema),
  pubCtrl.eliminarPublicacion
)
router.put(
  '/publicaciones/:pubId',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsDeletePubSchema),
  validate(editarPubSchema),
  pubCtrl.editarPublicacion
)
router.post(
  '/votar-encuesta',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validate(votarEncuestaSchema),
  pubCtrl.votarEncuesta
)

// Rutas dinámicas con :id deben ir debajo
router.get('/:id', validateParams(paramsIdSchema), ctrl.detalle)
router.get(
  '/:id/estado-membresia',
  authOpcional,
  validateParams(paramsIdSchema),
  miembroCtrl.obtenerEstadoMembresia
)
router.get(
  '/:id/publicaciones',
  authOpcional,
  validateParams(paramsIdSchema),
  pubCtrl.publicaciones
)
router.put(
  '/:id',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(crearComunidadSchema),
  ctrl.editar
)
router.delete('/:id', authMiddleware, limiterWrite, validateParams(paramsIdSchema), ctrl.eliminar)
router.post(
  '/:id/unirse',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('COMUNIDADES'),
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(unirseComunidadSchema),
  miembroCtrl.unirse
)
router.post(
  '/:id/salir',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  miembroCtrl.salir
)
router.get(
  '/:id/solicitudes',
  authMiddleware,
  validateParams(paramsIdSchema),
  miembroCtrl.listarSolicitudes
)
router.post(
  '/:id/solicitudes/responder',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(responderSolicitudSchema),
  miembroCtrl.responderSolicitud
)
router.post(
  '/:id/publicar',
  authMiddleware,
  requireTermsAccepted,
  requireFeature('COMUNIDADES'),
  limiterWrite,
  validateParams(paramsIdSchema),
  validate(postFeedSchema),
  pubCtrl.publicar
)
router.get('/:id/miembros', validateParams(paramsIdSchema), miembroCtrl.listarMiembros)
router.delete(
  '/:id/miembros/:usuarioId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsComunidadMiembroSchema),
  validate(expulsarMiembroSchema),
  miembroCtrl.expulsarMiembro
)
router.patch(
  '/:id/miembros/:usuarioId/rol',
  authMiddleware,
  limiterWrite,
  validateParams(paramsComunidadMiembroSchema),
  validate(cambiarRolSchema),
  miembroCtrl.cambiarRol
)
router.post(
  '/:id/publicaciones/:pubId/comentar',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsComunidadPubSchema),
  validate(comentarioSchema),
  pubCtrl.comentar
)
router.post(
  '/:id/publicaciones/:pubId/like',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsComunidadPubSchema),
  pubCtrl.likePublicacion
)

export default router
