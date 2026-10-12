import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { AnimeController } from '../controllers/AnimeController'
import { limiterProxyImagen } from '../middlewares/rateLimit'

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

router.get('/admin/clear-synopsis', ctrl.clearSynopsis) // Temporary route to clear prod db
router.get('/', ctrl.buscar)
router.get('/populares', ctrl.populares)
router.get('/emision', ctrl.emision)
router.get('/personajes', ctrl.personajes)
router.get('/proxy-image', limiterProxyImagen, ctrl.proxyImage)
router.get('/jikan/upcoming', ctrl.jikanUpcoming)
router.get('/jikan/schedules/:day', ctrl.jikanScheduleByDay)
router.get('/jikan/schedules', ctrl.jikanSchedules)
router.get('/:externalId', ctrl.detalle)

export default router
