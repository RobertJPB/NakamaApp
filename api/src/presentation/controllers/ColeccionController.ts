import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'
import { BuscarColecciones } from '../../application/usecases/coleccion/BuscarColecciones'
import {
  ObtenerColeccionesEditoriales,
  ObtenerColeccionesPorUsuario,
  ObtenerDetalleColeccion,
  CrearColeccion,
  EditarColeccion,
  EliminarColeccion,
  AgregarAnimeColeccion,
  QuitarAnimeColeccion,
} from '../../application/usecases/coleccion/ColeccionUseCases'

export class ColeccionController {
  constructor(
    private readonly obtenerColeccionesEditoriales: ObtenerColeccionesEditoriales,
    private readonly obtenerColeccionesPorUsuario: ObtenerColeccionesPorUsuario,
    private readonly buscarColecciones: BuscarColecciones,
    private readonly obtenerDetalleColeccion: ObtenerDetalleColeccion,
    private readonly crearColeccionUseCase: CrearColeccion,
    private readonly editarColeccionUseCase: EditarColeccion,
    private readonly eliminarColeccionUseCase: EliminarColeccion,
    private readonly agregarAnimeColeccion: AgregarAnimeColeccion,
    private readonly quitarAnimeColeccion: QuitarAnimeColeccion
  ) {}

  editoriales = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = parsePagination(req.query, 20, 50)
      const resultado = await this.obtenerColeccionesEditoriales.execute(page, limit)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  porUsuario = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.obtenerColeccionesPorUsuario.execute(req.params.usuarioId)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      const colecciones = await this.buscarColecciones.execute(q)
      res.json(colecciones)
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const coleccion = await this.obtenerDetalleColeccion.execute(req.params.id)
      res.json(coleccion)
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.crearColeccionUseCase.execute({
        usuarioId: req.userId,
        titulo: req.body.titulo,
        descripcion: req.body.descripcion,
        imagenUrl: req.body.imagenUrl,
        esPublica: req.body.esPublica ?? true,
      })
      res.status(201).json(resultado)
    } catch (err) {
      next(err)
    }
  }

  editar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.editarColeccionUseCase.execute(
        req.params.id,
        req.body,
        req.userId
      )
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarColeccionUseCase.execute(req.params.id, req.userId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }

  agregarAnime = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.agregarAnimeColeccion.execute(
        req.params.id,
        req.body.animeId,
        req.body.posicion ?? 0,
        req.body.nota
      )
      res.status(201).json({ mensaje: 'Anime agregado a la colección' })
    } catch (err) {
      next(err)
    }
  }

  quitarAnime = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.quitarAnimeColeccion.execute(req.params.id, req.params.animeId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }
}
