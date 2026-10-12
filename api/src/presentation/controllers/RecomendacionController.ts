import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { ObtenerRecomendaciones } from '../../application/usecases/anime/ObtenerRecomendaciones'

export class RecomendacionController {
  constructor(private readonly obtenerRecomendacionesUseCase: ObtenerRecomendaciones) {}

  obtenerRecomendaciones = async (req: Request, res: Response) => {
    try {
      const { usuarioId } = req.params
      const recomendados = await this.obtenerRecomendacionesUseCase.execute(usuarioId)
      res.json(recomendados)
    } catch (error) {
      logger.error({ err: error }, '[RecomendacionController] Error:')
      res.status(500).json({ error: 'Error al obtener recomendaciones' })
    }
  }
}
