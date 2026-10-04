import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { ResenaController } from '../controllers/ResenaController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { crearResenaSchema, paramsPersonajeIdSchema, crearResenaPersonajeSchema, paramsIdSchema } from '../validations/schemas'

const router = Router()
const ctrl = new ResenaController(container.obtenerResenasRecientes, container.buscarResenas, container.obtenerResenasPorAnime, container.obtenerResenasPorUsuario, container.obtenerDetalleAnime, container.animeDataService, container.crearResena, container.logrosUseCases, container.crearResenaPersonaje, container.resenaDataService, container.eliminarResena, container.animeCache, container.editarResena, container.toggleLikeResena)

router.get('/recientes', ctrl.recientes)
router.get('/buscar', ctrl.buscar)
router.get('/anime/:animeId', authOpcional, ctrl.porAnime)
router.get('/usuario/:usuarioId', authOpcional, ctrl.porUsuario)
router.post('/', authMiddleware, validate(crearResenaSchema), ctrl.crear)
router.post('/personaje/:personajeId', authMiddleware, validateParams(paramsPersonajeIdSchema), validate(crearResenaPersonajeSchema), ctrl.crearPersonaje)
router.put('/:id', authMiddleware, validateParams(paramsIdSchema), validate(crearResenaSchema), ctrl.editar)
router.delete('/:id', authMiddleware, validateParams(paramsIdSchema), ctrl.eliminar)
router.post('/:id/like', authMiddleware, validateParams(paramsIdSchema), ctrl.toggleLike)

export default router
