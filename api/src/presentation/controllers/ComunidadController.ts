import { Request, Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { parsePagination } from '../middlewares/pagination'
import {
  CrearComunidad,
  EditarComunidad,
  EliminarComunidad,
  BuscarComunidades,
  ListarComunidades,
  ObtenerDetalleComunidad,
} from '../../application/usecases/comunidad/ComunidadUseCases'

export class ComunidadController {
  constructor(
    private readonly listarComunidadesUseCase: ListarComunidades,
    private readonly obtenerDetalleComunidadUseCase: ObtenerDetalleComunidad,
    private readonly crearComunidadUseCase: CrearComunidad,
    private readonly editarComunidadUseCase: EditarComunidad,
    private readonly eliminarComunidadUseCase: EliminarComunidad,
    private readonly buscarComunidades: BuscarComunidades
  ) {}

  listar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tipo = req.query.tipo as string | undefined
      const { page, limit } = parsePagination(req.query as any, 20, 50)
      const resultado = await this.listarComunidadesUseCase.execute(tipo, page, limit)
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  buscar = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q ?? '').trim()
      if (q.length < 2) return res.json([])
      const comunidades = await this.buscarComunidades.execute(q)
      res.json(comunidades)
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const comunidad = await this.obtenerDetalleComunidadUseCase.execute(req.params.id)
      res.json(comunidad)
    } catch (err) {
      next(err)
    }
  }

  crear = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.crearComunidadUseCase.execute({
        nombre: req.body.nombre,
        descripcion: req.body.descripcion,
        imagenUrl: req.body.imagenUrl,
        bannerUrl: req.body.bannerUrl,
        tipo: req.body.tipo ?? 'anime',
        esPrivada: req.body.esPrivada,
        creadoPor: req.userId,
      })
      res.status(201).json(resultado)
    } catch (err) {
      next(err)
    }
  }

  editar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      const resultado = await this.editarComunidadUseCase.execute(req.params.id, req.userId, {
        nombre: req.body.nombre,
        descripcion: req.body.descripcion,
        imagenUrl: req.body.imagenUrl,
        bannerUrl: req.body.bannerUrl,
        tipo: req.body.tipo,
        esPrivada: req.body.esPrivada,
      })
      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }

  eliminar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)
      await this.eliminarComunidadUseCase.execute(req.params.id, req.userId)
      res.json({ mensaje: 'Comunidad eliminada con éxito' })
    } catch (err) {
      next(err)
    }
  }
}
