import { Router } from 'express'
import { UsuarioController } from '../controllers/UsuarioController'
import { UsuarioSocialController } from '../controllers/UsuarioSocialController'
import { EstadisticasController } from '../controllers/EstadisticasController'
import { ExportarDatosController } from '../controllers/ExportarDatosController'
import { AvatarController } from '../controllers/AvatarController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { limiterWrite, limiterExport } from '../middlewares/rateLimit'
import { requireTermsAccepted } from '../middlewares/requireTermsAccepted.middleware'
import {
  actualizarPerfilSchema,
  dispositivoSchema,
  paramsIdSchema,
  emptySchema,
  aceptarTerminosSchema,
} from '../validations/schemas'
import { container } from '../../infrastructure/container'

const router = Router()

const ctrl = new UsuarioController(
  container.obtenerUsuarioActual,
  container.obtenerPerfilUsuario,
  container.comprobarBloqueo,
  container.actualizarPerfil,
  container.eliminarCuenta,
  container.obtenerActividadUsuario,
  container.registrarDispositivoUsuario,
  container.aceptarTerminos
)

const socialCtrl = new UsuarioSocialController(
  container.toggleSeguir,
  container.bloquearUsuario,
  container.desbloquearUsuario,
  container.listarBloqueados,
  container.listarSeguidores,
  container.listarSiguiendo,
  container.buscarUsuarios,
  container.obtenerUsuariosSugeridos
)

const avatarCtrl = new AvatarController(container.obtenerAvatarUsuario)
const statsCtrl = new EstadisticasController(container.obtenerEstadisticasUsuario)
const exportarCtrl = new ExportarDatosController(container.exportarDatosUsuario)

router.get('/me', authMiddleware, ctrl.me)
router.get('/me/exportar', authMiddleware, limiterExport, exportarCtrl.exportar)
router.post(
  '/me/aceptar-terminos',
  authMiddleware,
  limiterWrite,
  validate(aceptarTerminosSchema),
  ctrl.aceptarTerminos
)
router.get('/bloqueados', authMiddleware, socialCtrl.bloqueados)
router.get('/sugeridos', authOpcional, socialCtrl.sugeridos)
router.get('/buscar', authOpcional, socialCtrl.buscar)
router.put(
  '/me',
  authMiddleware,
  limiterWrite,
  requireTermsAccepted,
  validate(actualizarPerfilSchema),
  ctrl.actualizar
)
router.delete('/me', authMiddleware, limiterWrite, validate(emptySchema), ctrl.eliminarCuenta)
router.get('/:username', authOpcional, ctrl.perfil)
router.get('/:username/estadisticas', authOpcional, statsCtrl.getEstadisticasUsuario)
router.get('/:username/actividad', authOpcional, ctrl.actividad)
router.get('/:username/avatar', avatarCtrl.obtener)
router.post(
  '/:id/seguir',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  socialCtrl.seguir
)
router.get('/:id/seguidores', socialCtrl.seguidores)
router.get('/:id/siguiendo', socialCtrl.siguiendo)
router.post(
  '/dispositivos',
  authMiddleware,
  limiterWrite,
  validate(dispositivoSchema),
  ctrl.registrarDispositivo
)
router.post(
  '/:id/bloquear',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  socialCtrl.bloquear
)
router.delete(
  '/:id/bloquear',
  authMiddleware,
  limiterWrite,
  validateParams(paramsIdSchema),
  socialCtrl.desbloquear
)

export default router
