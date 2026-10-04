import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { MerchandisingController } from '../controllers/MerchandisingController'

const router = Router()
const merchandisingController = new MerchandisingController()

router.get('/search', merchandisingController.search)
router.get('/all', merchandisingController.all)
router.get('/mangas-por-anime', merchandisingController.mangasPorAnime)
router.get('/tendencias', merchandisingController.tendencias)

export default router
