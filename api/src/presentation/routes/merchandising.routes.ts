import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { MerchandisingController } from '../controllers/MerchandisingController'

import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService'
import { MangaVolumesProvider } from '../../application/services/merchandising/providers/MangaVolumesProvider'

const router = Router()
const merchandisingController = new MerchandisingController(
  container.buscarMerchandisingExterno,
  container.listarMerchandisingTienda,
  container.obtenerMangasPorAnime,
  container.obtenerTendenciasMerchandising
)

router.get('/search', merchandisingController.search)
router.get('/all', merchandisingController.all)
router.get('/mangas-por-anime', merchandisingController.mangasPorAnime)
router.get('/tendencias', merchandisingController.tendencias)

export default router
