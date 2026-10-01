import { Router } from 'express'
import { ComunidadController } from '../controllers/ComunidadController'
import { authMiddleware, authOpcional } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, emptySchema } from '../middlewares/validate.middleware'
import { crearComunidadSchema, postFeedSchema } from '../validations/schemas'

const router = Router()
const ctrl = new ComunidadController()

router.get('/', validate(emptySchema), ctrl.listar)
router.get('/buscar', validate(emptySchema), ctrl.buscar)
router.post('/', authMiddleware, validate(crearComunidadSchema), ctrl.crear)
router.delete('/publicaciones/:pubId', authMiddleware, validate(emptySchema), ctrl.eliminarPublicacion)
router.put('/publicaciones/:pubId', authMiddleware, validate(emptySchema), ctrl.editarPublicacion)
router.post('/votar-encuesta', authMiddleware, validate(emptySchema), ctrl.votarEncuesta)

// Rutas dinámicas con :id deben ir debajo
router.get('/:id', validate(emptySchema), ctrl.detalle)
router.get('/:id/publicaciones', authOpcional, validate(emptySchema), ctrl.publicaciones)
router.put('/:id', authMiddleware, validate(crearComunidadSchema), ctrl.editar)
router.delete('/:id', authMiddleware, validate(emptySchema), ctrl.eliminar)
router.post('/:id/unirse', authMiddleware, validate(emptySchema), ctrl.unirse)
router.post('/:id/salir', authMiddleware, validate(emptySchema), ctrl.salir)
router.post('/:id/publicar', authMiddleware, validate(postFeedSchema), ctrl.publicar)
router.get('/:id/miembros', validate(emptySchema), ctrl.listarMiembros)
router.delete('/:id/miembros/:usuarioId', authMiddleware, validate(emptySchema), ctrl.expulsarMiembro)
router.patch('/:id/miembros/:usuarioId/rol', authMiddleware, validate(emptySchema), ctrl.cambiarRol)
router.post('/:id/publicaciones/:pubId/comentar', authMiddleware, validate(emptySchema), ctrl.comentar)
router.post('/:id/publicaciones/:pubId/like', authMiddleware, validate(emptySchema), ctrl.likePublicacion)

export default router
