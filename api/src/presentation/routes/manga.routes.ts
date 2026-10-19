import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { MangaController } from '../controllers/MangaController'
import { validateQuery, validateParams } from '../middlewares/validate.middleware'
import { buscarMangaQuerySchema, paramsMangaDetalleSchema } from '../validations/schemas'

const router = Router()
const controller = new MangaController(container.animeService)

router.get('/buscar', validateQuery(buscarMangaQuerySchema), controller.buscar)
router.get('/detalle/:externalId', validateParams(paramsMangaDetalleSchema), controller.detalle)

export default router
