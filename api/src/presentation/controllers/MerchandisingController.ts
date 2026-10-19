import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import {
  BuscarMerchandisingExterno,
  ListarMerchandisingTienda,
  ObtenerMangasPorAnime,
  ObtenerTendenciasMerchandising,
} from '../../application/usecases/merchandising/MerchandisingUseCases'

import { parsePagination } from '../middlewares/pagination'

export class MerchandisingController {
  constructor(
    private readonly buscarMerchandisingExterno: BuscarMerchandisingExterno,
    private readonly listarMerchandisingTienda: ListarMerchandisingTienda,
    private readonly obtenerMangasPorAnime: ObtenerMangasPorAnime,
    private readonly obtenerTendenciasMerchandising: ObtenerTendenciasMerchandising
  ) {}

  /** Búsqueda dinámica por anime (per-anime tienda) */
  search = async (req: Request, res: Response): Promise<void> => {
    try {
      const q = req.query.q as string
      const { limit } = parsePagination(req.query, 8, 24)
      const img = req.query.img as string

      const results = await this.buscarMerchandisingExterno.execute(q, limit, img)
      res.status(200).json({ data: results })
    } catch (error: unknown) {
      const err = error as { status?: number; statusCode?: number; message?: string }
      if (err?.status === 400 || err?.statusCode === 400) {
        res.status(400).json({ error: err.message || 'Error en la solicitud' })
        return
      }
      logger.error({ err: error }, '[MerchandisingController] Search error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /** Tienda general pública */
  all = async (req: Request, res: Response): Promise<void> => {
    try {
      const q = (req.query.q as string) || ''
      const categoria = (req.query.categoria as string) || ''
      const anime = (req.query.anime as string) || ''
      const { page, limit } = parsePagination(req.query, 48, 96)

      const result = await this.listarMerchandisingTienda.execute({
        q,
        categoria,
        anime,
        page,
        limit,
      })

      res.json(result)
    } catch (error) {
      logger.error({ err: error }, '[MerchandisingController] All error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /** Búsqueda dinámica de volúmenes de manga para un anime específico */
  mangasPorAnime = async (req: Request, res: Response): Promise<void> => {
    try {
      const anime = (req.query.anime as string)?.trim()
      const { limit } = parsePagination(req.query, 20, 50)

      const result = await this.obtenerMangasPorAnime.execute(anime, limit)
      res.json(result)
    } catch (error: unknown) {
      const err = error as { status?: number; statusCode?: number; message?: string }
      if (err?.status === 400 || err?.statusCode === 400) {
        res.status(400).json({ error: err.message || 'Error en la solicitud' })
        return
      }
      logger.error({ err: error }, '[MerchandisingController] MangasPorAnime error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /** Productos en tendencia */
  tendencias = async (_req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.obtenerTendenciasMerchandising.execute()
      res.json(result)
    } catch (error) {
      logger.error({ err: error }, '[MerchandisingController] Tendencias error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
