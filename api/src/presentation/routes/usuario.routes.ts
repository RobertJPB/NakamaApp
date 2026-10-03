import { Router } from 'express'
import { UsuarioController } from '../controllers/UsuarioController'
import { EstadisticasController } from '../controllers/EstadisticasController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate } from '../middlewares/validate.middleware'
import { actualizarPerfilSchema, dispositivoSchema } from '../validations/schemas'
import { container } from '../../infrastructure/container'

const router = Router()
const ctrl = new UsuarioController()
const statsCtrl = new EstadisticasController(container.obtenerEstadisticasUsuario)

router.get('/me', authMiddleware, ctrl.me)
router.get('/sugeridos', authOpcional, ctrl.sugeridos)
router.get('/buscar', authOpcional, ctrl.buscar)
router.get('/:username', authOpcional, ctrl.perfil)
router.get('/:username/estadisticas', authOpcional, statsCtrl.getEstadisticasUsuario)
router.get('/:username/actividad', authOpcional, ctrl.actividad)
router.put('/me', authMiddleware, validate(actualizarPerfilSchema), ctrl.actualizar)
router.delete('/me', authMiddleware, ctrl.eliminarCuenta)
router.post('/:id/seguir', authMiddleware, ctrl.toggleSeguir)
router.get('/:id/seguidores', ctrl.seguidores)
router.get('/:id/siguiendo', ctrl.siguiendo)
router.post('/dispositivos', authMiddleware, validate(dispositivoSchema), ctrl.registrarDispositivo)
router.post('/:id/bloquear', authMiddleware, ctrl.bloquear)
router.delete('/:id/bloquear', authMiddleware, ctrl.desbloquear)

export default router
