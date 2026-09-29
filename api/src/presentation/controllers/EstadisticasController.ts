import { logger } from '../../../../../../../../utils/logger'
import { Request, Response, NextFunction } from 'express'
import { ObtenerEstadisticasUsuario } from '../../application/usecases/usuario/ObtenerEstadisticasUsuario'

export class EstadisticasController {
  constructor(private obtenerEstadisticasUsuario: ObtenerEstadisticasUsuario) {}

  getEstadisticasUsuario = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const { username } = req.params
      const periodo = req.query.period as string

      const estadisticas = await this.obtenerEstadisticasUsuario.ejecutar(username, periodo)
      res.json(estadisticas)
    } catch (error: any) {
      logger.error('Estadisticas Error:', error)
      res.status(500).json({ error: error.message || 'Error desconocido', stack: error.stack })
    }
  }
}
