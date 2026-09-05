import { Router } from 'express'
import { MangaController } from '../controllers/MangaController'

const router = Router()
const controller = new MangaController()

router.get('/buscar', controller.buscar)
router.get('/detalle/:externalId', controller.detalle)

export default router
