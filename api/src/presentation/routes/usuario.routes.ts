import { Router } from 'express'
import { UsuarioController } from '../controllers/UsuarioController'
import { EstadisticasController } from '../controllers/EstadisticasController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import {
  actualizarPerfilSchema,
  dispositivoSchema,
  paramsIdSchema,
  emptySchema,
} from '../validations/schemas'
import { container } from '../../infrastructure/container'

const router = Router()
const ctrl = new UsuarioController(
  container.obtenerUsuarioActual,
  container.obtenerPerfilUsuario,
  container.comprobarBloqueo,
  container.actualizarPerfil,
  container.eliminarCuenta,
  container.toggleSeguir,
  container.bloquearUsuario,
  container.desbloquearUsuario,
  container.listarBloqueados,
  container.listarSeguidores,
  container.listarSiguiendo,
  container.buscarUsuarios,
  container.obtenerUsuariosSugeridos,
  container.obtenerActividadUsuario,
  container.registrarDispositivoUsuario
)
const statsCtrl = new EstadisticasController(container.obtenerEstadisticasUsuario)

router.get('/me', authMiddleware, ctrl.me)
router.get('/bloqueados', authMiddleware, ctrl.bloqueados)
router.get('/sugeridos', authOpcional, ctrl.sugeridos)
router.get('/buscar', authOpcional, ctrl.buscar)
router.get('/:username', authOpcional, ctrl.perfil)
router.get('/:username/estadisticas', authOpcional, statsCtrl.getEstadisticasUsuario)
router.get('/:username/actividad', authOpcional, ctrl.actividad)
router.put('/me', authMiddleware, validate(actualizarPerfilSchema), ctrl.actualizar)
router.delete('/me', authMiddleware, validate(emptySchema), ctrl.eliminarCuenta)
router.post('/:id/seguir', authMiddleware, validateParams(paramsIdSchema), ctrl.toggleSeguir)
router.get('/:id/seguidores', ctrl.seguidores)
router.get('/:id/siguiendo', ctrl.siguiendo)
router.post('/dispositivos', authMiddleware, validate(dispositivoSchema), ctrl.registrarDispositivo)
router.post('/:id/bloquear', authMiddleware, validateParams(paramsIdSchema), ctrl.bloquear)
router.delete('/:id/bloquear', authMiddleware, validateParams(paramsIdSchema), ctrl.desbloquear)

export default router
