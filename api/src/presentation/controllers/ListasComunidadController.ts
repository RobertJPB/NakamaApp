import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import {
  ListarListasComunidad,
  ObtenerListaPublica,
} from '../../application/usecases/biblioteca/BibliotecaUseCases'

export class ListasComunidadController {
  constructor(
    private listarListasComunidad: ListarListasComunidad,
    private obtenerListaPublica: ObtenerListaPublica
  ) {}

  listar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const limite = Number(req.query.limit) || 24
      const listas = await this.listarListasComunidad.execute(req.userId, limite)
      res.json({ listas })
    } catch (err) {
      next(err)
    }
  }

  detalle = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const lista = await this.obtenerListaPublica.execute(req.params.columnaId, req.userId)
      res.json(lista)
    } catch (err) {
      next(err)
    }
  }
}
