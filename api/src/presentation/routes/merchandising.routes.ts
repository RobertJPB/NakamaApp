import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { MerchandisingController } from '../controllers/MerchandisingController'
import { validateQuery } from '../middlewares/validate.middleware'
import {
  searchMerchandisingQuerySchema,
  allMerchandisingQuerySchema,
  mangasPorAnimeQuerySchema,
  tendenciasMerchandisingQuerySchema,
} from '../validations/schemas'

const router = Router()
const merchandisingController = new MerchandisingController(
  container.buscarMerchandisingExterno,
  container.listarMerchandisingTienda,
  container.obtenerMangasPorAnime,
  container.obtenerTendenciasMerchandising
)

router.get('/search', validateQuery(searchMerchandisingQuerySchema), merchandisingController.search)
router.get('/all', validateQuery(allMerchandisingQuerySchema), merchandisingController.all)
router.get(
  '/mangas-por-anime',
  validateQuery(mangasPorAnimeQuerySchema),
  merchandisingController.mangasPorAnime
)
router.get(
  '/tendencias',
  validateQuery(tendenciasMerchandisingQuerySchema),
  merchandisingController.tendencias
)

export default router
