import { Response, NextFunction } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { DomainError } from '../../domain/errors/DomainError'
import {
  ObtenerRecordatoriosUsuario,
  ToggleRecordatorio,
} from '../../application/usecases/recordatorio/RecordatorioUseCases'

export class RecordatorioController {
  constructor(
    private obtenerRecordatoriosUsuario: ObtenerRecordatoriosUsuario,
    private toggleRecordatorioUseCase: ToggleRecordatorio
  ) {}

  obtenerMisRecordatorios = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)

      const recordatorios = await this.obtenerRecordatoriosUsuario.execute(usuarioId)
      res.json(recordatorios)
    } catch (err) {
      next(err)
    }
  }

  toggle = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const usuarioId = req.userId
      if (!usuarioId) throw new DomainError('No autorizado', 401)

      const { externalId, titulo, imagenUrl, fechaEstreno } = req.body

      let parsedDate: Date | undefined
      if (fechaEstreno) {
        parsedDate = new Date(fechaEstreno)
      }

      const resultado = await this.toggleRecordatorioUseCase.execute(usuarioId, {
        externalId,
        titulo,
        imagenUrl,
        fechaEstreno: parsedDate,
      })

      res.json(resultado)
    } catch (err) {
      next(err)
    }
  }
}
