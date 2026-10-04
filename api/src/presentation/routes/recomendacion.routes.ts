import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { RecomendacionController } from '../controllers/RecomendacionController'

const router = Router()
const controller = new RecomendacionController(container.resenaDataService, container.animeService)

router.get('/usuario/:usuarioId', controller.obtenerRecomendaciones)

export default router
