import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import { ExportarDatosUsuario } from '../../application/usecases/usuario/ExportarDatosUsuario'

export class ExportarDatosController {
  constructor(private readonly exportarDatosUseCase: ExportarDatosUsuario) {}

  exportar = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.userId) throw new DomainError('No autenticado', 401)

      const datos = await this.exportarDatosUseCase.execute(req.userId)

      res.setHeader('Content-Type', 'application/json')
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="nakama-datos-${req.userId}-${datos.exportadoEn.slice(0, 10)}.json"`
      )
      res.json(datos)
    } catch (err) {
      next(err)
    }
  }
}
