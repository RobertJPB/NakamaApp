import { logger } from '../../utils/logger'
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
    } catch (error: unknown) {
      logger.error({ err: error }, 'Estadisticas Error:')
      res.status(500).json({
        error:
          error instanceof Error
            ? error instanceof Error
              ? error.message
              : String(error)
            : 'Error desconocido',
        stack: error instanceof Error ? error.stack : undefined,
      })
    }
  }
}
