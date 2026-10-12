import { logger } from '../../utils/logger'
import { Request, Response, NextFunction } from 'express'
import {
  ObtenerNoticiasRecientes,
  ObtenerNoticiasPopulares,
} from '../../application/usecases/noticias/NoticiasUseCases'
import { obtenerImagenProtegida } from '../../infrastructure/services/imageProxy'

export class NoticiasController {
  constructor(
    private readonly obtenerNoticiasRecientes: ObtenerNoticiasRecientes,
    private readonly obtenerNoticiasPopulares: ObtenerNoticiasPopulares
  ) {}

  getNoticias = async (req: Request, res: Response) => {
    try {
      const { limit = 6 } = req.query
      const noticias = await this.obtenerNoticiasRecientes.execute(Number(limit))
      res.json(noticias)
    } catch (error) {
      logger.error({ err: error })
      res.status(500).json({ error: 'Error al obtener noticias' })
    }
  }

  getPopular = async (_req: Request, res: Response) => {
    try {
      const noticias = await this.obtenerNoticiasPopulares.execute()
      res.json(noticias)
    } catch (error) {
      logger.error({ err: error }, 'Error fetching popular:')
      res.status(500).json({ error: 'Error al obtener noticias populares' })
    }
  }

  proxyImage = async (req: Request, res: Response, _next: NextFunction) => {
    try {
      const { url } = req.query
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: 'Falta la URL de la imagen' })
      }

      const { buffer, contentType } = await obtenerImagenProtegida(url)

      if (contentType) {
        res.setHeader('Content-Type', contentType)
      }
      res.setHeader('Cache-Control', 'public, max-age=31536000')
      res.send(buffer)
    } catch (error) {
      logger.error({ err: error }, 'Proxy Image Error:')
      res.status(500).json({ error: 'Error al cargar imagen' })
    }
  }
}
