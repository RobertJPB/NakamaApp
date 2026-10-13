import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'
import {
  ListarPublicacionesComunidadDirecto,
  CrearPublicacionComunidad,
  EliminarPublicacionComunidad,
  EditarPublicacionComunidad,
  VotarEncuestaComunidad,
  ComentarPublicacionComunidad,
} from '../../application/usecases/comunidad/ComunidadUseCases'

export class ComunidadPublicacionController {
  constructor(
    private readonly listarPublicacionesComunidadDirecto: ListarPublicacionesComunidadDirecto,
    private readonly crearPublicacionComunidad: CrearPublicacionComunidad,
    private readonly eliminarPublicacionComunidad: EliminarPublicacionComunidad,
    private readonly editarPublicacionComunidad: EditarPublicacionComunidad,
    private readonly votarEncuestaComunidad: VotarEncuestaComunidad,
    private readonly comentarPublicacionComunidad: ComentarPublicacionComunidad
  ) {}

  publicaciones = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = parsePagination(req.query as any, 20, 50)
      const seccion = req.query.seccion as string | undefined
      const posts = await this.listarPublicacionesComunidadDirecto.execute(
        req.params.id,
        seccion,
        page,
        limit,
        req.userId
      )
      res.json({ comunidadId: req.params.id, publicaciones: posts })
    } catch (err) {
      next(err)
    }
  }

  publicar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { tipo, titulo, contenido, imagenUrl, opciones, resenaId, seccion } = req.body

      const nuevaPub = await this.crearPublicacionComunidad.execute({
        comunidadId: req.params.id,
        usuarioId: req.userId,
        tipo,
        seccion,
        titulo,
        contenido,
        imagenUrl,
        resenaId,
        opciones,
      })
      res.status(201).json(nuevaPub)
    } catch (err) {
      next(err)
    }
  }

  eliminarPublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarPublicacionComunidad.execute(req.params.pubId, req.userId)
      res.json({ mensaje: 'Publicación eliminada correctamente' })
    } catch (err) {
      next(err)
    }
  }

  editarPublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { contenido } = req.body
      await this.editarPublicacionComunidad.execute(req.params.pubId, req.userId, contenido)
      res.json({ mensaje: 'Publicación actualizada' })
    } catch (err) {
      next(err)
    }
  }

  votarEncuesta = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const opcionId = req.body.opcionId
      const resultado = await this.votarEncuestaComunidad.execute(opcionId, req.userId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  comentar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const { pubId } = req.params
      const { contenido } = req.body
      const comentario = await this.comentarPublicacionComunidad.execute(
        pubId,
        req.userId,
        contenido
      )
      res.status(201).json(comentario)
    } catch (err) {
      next(err)
    }
  }

  likePublicacion = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      res.json({ mensaje: 'Like registrado', publicacionId: req.params.pubId })
    } catch (err) {
      next(err)
    }
  }
}
