import { logger } from '../../utils/logger'
import { Response } from 'express'
import { AuthRequest } from '../../infrastructure/auth/SupabaseAuthMiddleware'
import { IRecordatorioRepository } from "../../domain/repositories/IRecordatorioRepository";

export class RecordatorioController {
  constructor(private recordatorioDataService: IRecordatorioRepository) {}

  obtenerMisRecordatorios = async (req: AuthRequest, res: Response) => {
    try {
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const recordatorios = await this.recordatorioDataService.findActivosByUsuario(usuarioId)
      res.json(recordatorios)
    } catch (err: unknown) {
      logger.error({ err })
      res.status(500).json({ error: 'Error al obtener recordatorios' })
    }
  }

  toggle = async (req: AuthRequest, res: Response) => {
    try {
      const usuarioId = req.userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const { externalId, titulo, imagenUrl, fechaEstreno } = req.body

      let parsedDate: Date | undefined
      if (fechaEstreno) {
        parsedDate = new Date(fechaEstreno)
      }

      const resultado = await this.recordatorioDataService.toggleRecordatorio(usuarioId, {
        externalId,
        titulo,
        imagenUrl,
        fechaEstreno: parsedDate,
      })

      res.json(resultado)
    } catch (err: unknown) {
      logger.error({ err })
      res.status(500).json({ error: 'Error al alternar recordatorio' })
    }
  }
}

