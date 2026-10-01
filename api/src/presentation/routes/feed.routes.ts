import { Router } from 'express'
import { FeedController } from '../controllers/FeedController'
import { authMiddleware } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { validate, emptySchema } from '../middlewares/validate.middleware'
import { postFeedSchema, comentarioSchema } from '../validations/schemas'

const router = Router()
const ctrl = new FeedController()

router.get('/', authMiddleware, validate(emptySchema), ctrl.getFeed)
router.post('/', authMiddleware, validate(postFeedSchema), ctrl.postFeed)
router.delete('/:tipo/:id', authMiddleware, validate(emptySchema), ctrl.deleteFeedItem)
router.post('/:tipo/:id/like', authMiddleware, validate(emptySchema), ctrl.toggleLike)

router.get('/:tipo/:id/comentarios', validate(emptySchema), ctrl.getComments)
router.get('/:tipo/:id/comentarios/todos', validate(emptySchema), ctrl.getComentariosTodos)
router.post('/:tipo/:id/comentarios', authMiddleware, validate(comentarioSchema), ctrl.postComment)
router.delete('/:tipo/:id/comentarios/:comentarioId', authMiddleware, validate(emptySchema), ctrl.deleteComment)

export default router
