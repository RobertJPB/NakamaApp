import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { IColeccionRepository } from '../../domain/repositories/IColeccionRepository'
import { BuscarColecciones } from '../../application/usecases/coleccion/BuscarColecciones'

export class ColeccionController {
  constructor(
    private coleccionDataService: IColeccionRepository,
    private buscarColecciones: BuscarColecciones
  ) {}

  editoriales = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page) || 1
      const limit = Number(req.query.limit) || 20
      const resultado = await this.coleccionDataService.findEditoriales(page, limit)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  porUsuario = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const resultado = await this.coleccionDataService.findByUsuario(req.params.usuarioId)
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
      const coleccion = await this.coleccionDataService.findById(req.params.id)
      if (!coleccion) throw new DomainError('Colección no encontrada', 404)
      res.json(coleccion)
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.coleccionDataService.create({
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
      const resultado = await this.coleccionDataService.update(req.params.id, req.body)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.coleccionDataService.delete(req.params.id, req.userId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }

  agregarAnime = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.coleccionDataService.agregarAnime(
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
      await this.coleccionDataService.quitarAnime(req.params.id, req.params.animeId)
      res.status(204).send()
    } catch (err) {
      next(err)
    }
  }
}
