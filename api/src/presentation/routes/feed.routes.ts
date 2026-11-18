import { container } from '../../infrastructure/container'
import { Router } from 'express'
import { FeedController } from '../controllers/FeedController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, validateParams } from '../middlewares/validate.middleware'
import { limiterWrite } from '../middlewares/rateLimit'
import { feedConcurrencyLimiter } from '../middlewares/concurrencyLimiter'
import { requireTermsAccepted } from '../middlewares/requireTermsAccepted.middleware'
import {
  postFeedSchema,
  comentarioSchema,
  paramsFeedTipoIdSchema,
  paramsFeedComentarioSchema,
} from '../validations/schemas'

const router = Router()
const ctrl = new FeedController(
  container.obtenerFeed,
  container.crearPublicacionFeed,
  container.eliminarResena,
  container.eliminarFeedResena,
  container.eliminarPublicacionFeed,
  container.toggleLikeResena,
  container.toggleLikePublicacion,
  container.obtenerComentarios,
  container.obtenerComentariosPaginados,
  container.crearComentario,
  container.eliminarComentario,
  container.toggleLikeComentario
)

router.get('/', authMiddleware, feedConcurrencyLimiter, ctrl.getFeed)
router.post(
  '/',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validate(postFeedSchema),
  ctrl.postFeed
)
router.delete(
  '/:tipo/:id',
  authMiddleware,
  limiterWrite,
  validateParams(paramsFeedTipoIdSchema),
  ctrl.deleteFeedItem
)
router.post(
  '/:tipo/:id/like',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsFeedTipoIdSchema),
  ctrl.toggleLike
)

router.get('/:tipo/:id/comentarios', validateParams(paramsFeedTipoIdSchema), ctrl.getComments)
router.get(
  '/:tipo/:id/comentarios/todos',
  validateParams(paramsFeedTipoIdSchema),
  ctrl.getComentariosTodos
)
router.post(
  '/:tipo/:id/comentarios',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsFeedTipoIdSchema),
  validate(comentarioSchema),
  ctrl.postComment
)
router.delete(
  '/:tipo/:id/comentarios/:comentarioId',
  authMiddleware,
  limiterWrite,
  validateParams(paramsFeedComentarioSchema),
  ctrl.deleteComment
)
router.post(
  '/:tipo/:id/comentarios/:comentarioId/like',
  authMiddleware,
  requireTermsAccepted,
  limiterWrite,
  validateParams(paramsFeedComentarioSchema),
  ctrl.likeComment
)

export default router
