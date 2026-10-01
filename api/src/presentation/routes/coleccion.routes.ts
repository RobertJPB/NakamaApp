import { Router } from 'express'
import { ColeccionController } from '../controllers/ColeccionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate } from '../middlewares/validate.middleware'
import { coleccionSchema, coleccionAnimeSchema } from '../validations/schemas'

const router = Router()
const ctrl = new ColeccionController()

router.get('/editoriales', ctrl.editoriales)
router.get('/usuario/:usuarioId', ctrl.porUsuario)
router.get('/buscar', ctrl.buscar)
router.get('/:id', ctrl.detalle)
router.post('/', authMiddleware, validate(coleccionSchema), ctrl.crear)
router.put('/:id', authMiddleware, validate(coleccionSchema), ctrl.editar)
router.delete('/:id', authMiddleware, ctrl.eliminar)
router.post('/:id/animes', authMiddleware, validate(coleccionAnimeSchema), ctrl.agregarAnime)
router.delete('/:id/animes/:animeId', authMiddleware, ctrl.quitarAnime)

export default router
