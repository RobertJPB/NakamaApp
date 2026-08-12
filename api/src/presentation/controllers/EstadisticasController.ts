import { Request, Response, NextFunction } from 'express'
import { ObtenerEstadisticasUsuario } from '../../application/usecases/usuario/ObtenerEstadisticasUsuario'
import { AppError } from '../middlewares/error.middleware'

export class EstadisticasController {
  constructor(
    private obtenerEstadisticasUsuario: ObtenerEstadisticasUsuario
  ) {}

  getEstadisticasUsuario = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { username } = req.params 
      const anioStr = req.query.year as string
      const anio = anioStr ? parseInt(anioStr, 10) : undefined

      const estadisticas = await this.obtenerEstadisticasUsuario.ejecutar(username, anio)
      res.json(estadisticas)
    } catch (error: any) {
      console.error("Estadisticas Error:", error);
      res.status(500).json({ error: error.message || 'Error desconocido', stack: error.stack })
    }
  }
}
