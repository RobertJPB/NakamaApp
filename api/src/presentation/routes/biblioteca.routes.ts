import { Router } from 'express'
import { BibliotecaController } from '../controllers/BibliotecaController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, emptySchema } from '../middlewares/validate.middleware'
import { bibliotecaSchema, actualizarBibliotecaSchema } from '../validations/schemas'

const router = Router()
const ctrl = new BibliotecaController()

router.get('/:usuarioId', ctrl.getLista)
router.get('/:usuarioId/stats', ctrl.getStats)
router.get('/:usuarioId/columnas', ctrl.getColumnas)
router.post('/columnas', authMiddleware, validate(emptySchema), ctrl.crearColumna)
router.put('/columnas/:columnaId', authMiddleware, validate(emptySchema), ctrl.actualizarColumna)
router.delete('/columnas/:columnaId', authMiddleware, validate(emptySchema), ctrl.eliminarColumna)
router.post('/columnas/:columnaId/guardar', authMiddleware, validate(emptySchema), ctrl.guardarColumna)
router.delete('/columnas/:columnaId/guardar', authMiddleware, validate(emptySchema), ctrl.quitarColumnaGuardada)
router.post('/', authMiddleware, validate(bibliotecaSchema), ctrl.agregar)
router.put('/:animeId', authMiddleware, validate(actualizarBibliotecaSchema), ctrl.actualizar)
router.delete('/:animeId', authMiddleware, validate(emptySchema), ctrl.eliminar)
router.post('/:animeId/favorito', authMiddleware, validate(emptySchema), ctrl.toggleFavorito)
router.post('/invitar/:columnaId', authMiddleware, validate(emptySchema), ctrl.generarInvite)
router.post('/aceptar', authMiddleware, validate(emptySchema), ctrl.aceptarInvite)

export default router
