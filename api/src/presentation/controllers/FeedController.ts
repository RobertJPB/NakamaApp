import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'

export class FeedController {
  constructor(private obtenerFeed: any, private crearPublicacionFeed: any, private eliminarResena: any, private eliminarFeedResena: any, private eliminarPublicacionFeed: any, private toggleLikeResena: any, private toggleLikePublicacion: any, private usuarioDataService: any, private obtenerComentarios: any, private obtenerComentariosPaginados: any, private crearComentario: any, private eliminarComentario: any) {}

  getFeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const limit = Number(req.query.limit) || 20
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
      const blockedIds = req.userId ? await this.usuarioDataService.getBloqueados(req.userId) : []
      const comentarios = await this.obtenerComentarios.execute(tipo, id, blockedIds)
      res.json(comentarios)
    } catch (err) {
      next(err)
    }
  }

  getComentariosTodos = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { tipo, id } = req.params
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : null
      const limit = Number(req.query.limit) || 20
      const blockedIds = req.userId ? await this.usuarioDataService.getBloqueados(req.userId) : []
      const resultado = await this.obtenerComentariosPaginados.execute(tipo, id, cursor, limit, blockedIds)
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
