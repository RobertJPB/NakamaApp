import { Router } from 'express'
import { ColeccionController } from '../controllers/ColeccionController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'

import { validate, emptySchema } from '../middlewares/validate.middleware'
import { coleccionSchema, coleccionAnimeSchema } from '../validations/schemas'

const router = Router()
const ctrl = new ColeccionController()

router.get('/editoriales', validate(emptySchema), ctrl.editoriales)
router.get('/usuario/:usuarioId', validate(emptySchema), ctrl.porUsuario)
router.get('/buscar', validate(emptySchema), ctrl.buscar)
router.get('/:id', validate(emptySchema), ctrl.detalle)
router.post('/', authMiddleware, validate(coleccionSchema), ctrl.crear)
router.put('/:id', authMiddleware, validate(coleccionSchema), ctrl.editar)
router.delete('/:id', authMiddleware, validate(emptySchema), ctrl.eliminar)
router.post('/:id/animes', authMiddleware, validate(coleccionAnimeSchema), ctrl.agregarAnime)
router.delete('/:id/animes/:animeId', authMiddleware, validate(emptySchema), ctrl.quitarAnime)

export default router
