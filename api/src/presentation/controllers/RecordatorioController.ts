import { logger } from '../../../../../../../../utils/logger'
import { Request, Response } from 'express'
import { container } from '../../infrastructure/container'

export class RecordatorioController {
  obtenerMisRecordatorios = async (req: Request, res: Response) => {
    try {
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const recordatorios = await container.recordatorioRepo.findActivosByUsuario(usuarioId)
      res.json(recordatorios)
    } catch (err: any) {
      logger.error(err)
      res.status(500).json({ error: 'Error al obtener recordatorios' })
    }
  }

  toggle = async (req: Request, res: Response) => {
    try {
      const usuarioId = (req as any).userId
      if (!usuarioId) return res.status(401).json({ error: 'No autorizado' })

      const { externalId, titulo, imagenUrl, fechaEstreno } = req.body

      let parsedDate: Date | undefined
      if (fechaEstreno) {
        parsedDate = new Date(fechaEstreno)
      }

      const resultado = await container.recordatorioRepo.toggleRecordatorio(usuarioId, {
        externalId,
        titulo,
        imagenUrl,
        fechaEstreno: parsedDate,
      })

      res.json(resultado)
    } catch (err: any) {
      logger.error(err)
      res.status(500).json({ error: 'Error al alternar recordatorio' })
    }
  }
}
