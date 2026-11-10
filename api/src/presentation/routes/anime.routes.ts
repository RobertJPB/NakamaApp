import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { AnimeController } from '../controllers/AnimeController'
import { limiterProxyImagen, limiterWrite } from '../middlewares/rateLimit'
import { authMiddleware, requireAdmin } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate } from '../middlewares/validate.middleware'
import { emptySchema } from '../validations/schemas'

const router = Router()
const ctrl = new AnimeController(
  container.buscarAnimes,
  container.obtenerDetalleAnime,
  container.obtenerAnimesPopulares,
  container.obtenerAnimesEnEmision,
  container.limpiarSinopsisAnimes,
  container.animeService,
  container.animeCache
)

router.post(
  '/admin/clear-synopsis',
  authMiddleware,
  requireAdmin,
  limiterWrite,
  validate(emptySchema),
  ctrl.clearSynopsis
)
router.get('/', ctrl.buscar)
router.get('/populares', ctrl.populares)
router.get('/emision', ctrl.emision)
router.get('/personajes', ctrl.personajes)
router.get('/proxy-image', limiterProxyImagen, ctrl.proxyImage)
router.get('/jikan/upcoming', ctrl.jikanUpcoming)
router.get('/jikan/schedules/:day', ctrl.jikanScheduleByDay)
router.get('/jikan/schedules', ctrl.jikanSchedules)
router.get('/moods', ctrl.moods)
router.get('/:externalId', ctrl.detalle)

export default router
