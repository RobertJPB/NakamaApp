import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { RankingController } from '../controllers/RankingController'
import { validateQuery } from '../middlewares/validate.middleware'
import { rankingQuerySchema } from '../validations/schemas'

const router = Router()
const ctrl = new RankingController(container.obtenerRanking)

router.get('/', validateQuery(rankingQuerySchema), ctrl.global)
router.get('/temporada', ctrl.temporada)
router.get('/mas-vistos', validateQuery(rankingQuerySchema), ctrl.masVistos)
router.get('/mas-gustados', validateQuery(rankingQuerySchema), ctrl.masGustados)

export default router
