import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'
import { ObtenerFeed } from '../../application/usecases/feed/ObtenerFeed'
import { CrearPublicacionFeed } from '../../application/usecases/feed/FeedUseCases'
import { EliminarResena } from '../../application/usecases/resena/EliminarResena'
import { EliminarFeedResena } from '../../application/usecases/feed/FeedUseCases'
import { EliminarPublicacionFeed } from '../../application/usecases/feed/FeedUseCases'
import { ToggleLikeResena } from '../../application/usecases/resena/ToggleLikeResena'
import { ToggleLikePublicacion } from '../../application/usecases/feed/FeedUseCases'
import { ObtenerComentarios } from '../../application/usecases/feed/FeedUseCases'
import { ObtenerComentariosPaginados } from '../../application/usecases/feed/FeedUseCases'
import { CrearComentario } from '../../application/usecases/feed/FeedUseCases'
import { EliminarComentario, ToggleLikeComentario } from '../../application/usecases/feed/FeedUseCases'

export class FeedController {
  constructor(
    private obtenerFeed: ObtenerFeed,
    private crearPublicacionFeed: CrearPublicacionFeed,
    private eliminarResena: EliminarResena,
    private eliminarFeedResena: EliminarFeedResena,
    private eliminarPublicacionFeed: EliminarPublicacionFeed,
    private toggleLikeResena: ToggleLikeResena,
    private toggleLikePublicacion: ToggleLikePublicacion,
    private obtenerComentarios: ObtenerComentarios,
    private obtenerComentariosPaginados: ObtenerComentariosPaginados,
    private crearComentario: CrearComentario,
    private eliminarComentario: EliminarComentario,
    private toggleLikeComentario: ToggleLikeComentario
  ) {}

  getFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { limit } = parsePagination(req.query, 20, 50)
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null
      let resultado = await this.obtenerFeed.execute({
        usuarioId: req.userId,
        cursor,
        limit,
      })

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
  postFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { contenido, tema, soloAmigos, tipo, opciones, imagenUrl } = req.body
      const nuevaPub = await this.crearPublicacionFeed.execute({
        usuarioId: req.userId,
        contenido,
        tema,
        soloAmigos,
        tipo,
        opciones,
        imagenUrl,
      })
      res.status(201).json(nuevaPub)
    } catch (err) {
      next(err)
    }
  }

  deleteFeedItem = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, id } = req.params

      if (tipo === 'resena') {
        await this.eliminarResena.execute({ resenaId: id, usuarioId: req.userId })
        await this.eliminarFeedResena.execute(id, req.userId)
      } else if (tipo === 'publicacion') {
        await this.eliminarPublicacionFeed.execute(id, req.userId)
      }
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }

  toggleLike = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, id } = req.params

      if (tipo === 'resena') {
        const resultado = await this.toggleLikeResena.execute({
          usuarioId: req.userId,
          resenaId: id,
        })
        return res.json(resultado)
      } else if (tipo === 'publicacion') {
        const resultado = await this.toggleLikePublicacion.execute(id, req.userId)
        return res.json(resultado)
      }
      res.status(400).json({ error: 'Tipo invalido' })
    } catch (err) {
      next(err)
    }
  }

  getComments = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { tipo, id } = req.params
      const comentarios = await this.obtenerComentarios.execute(tipo, id, req.userId)
      res.json(comentarios)
    } catch (err) {
      next(err)
    }
  }

  getComentariosTodos = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { tipo, id } = req.params
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null
      const { limit } = parsePagination(req.query, 20, 50)
      const resultado = await this.obtenerComentariosPaginados.execute(
        tipo,
        id,
        cursor,
        limit,
        req.userId
      )
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  postComment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, id } = req.params
      const { contenido, padreId } = req.body

      const nuevo = await this.crearComentario.execute({
        tipo,
        id,
        usuarioId: req.userId,
        contenido,
        padreId,
      })
      res.status(201).json(nuevo)
    } catch (err) {
      next(err)
    }
  }

  likeComment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, id, comentarioId } = req.params
      const resultado = await this.toggleLikeComentario.execute(tipo, id, comentarioId, req.userId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  deleteComment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, id, comentarioId } = req.params
      await this.eliminarComentario.execute(tipo, id, comentarioId, req.userId)
      res.status(200).json({ ok: true })
    } catch (err) {
      next(err)
    }
  }
}
