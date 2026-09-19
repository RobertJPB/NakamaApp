import { Request, Response } from 'express'
import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export class MerchandisingController {
  private merchandisingService: MerchandisingScraperService

  constructor() {
    this.merchandisingService = new MerchandisingScraperService()
  }

  /** Búsqueda dinámica por anime (per-anime tienda) */
  search = async (req: Request, res: Response): Promise<void> => {
    try {
      const q = req.query.q as string
      const limit = parseInt(req.query.limit as string) || 8
      const img = req.query.img as string

      if (!q) {
        res.status(400).json({ error: 'Query parameter "q" is required' })
        return
      }

      const results = await this.merchandisingService.searchMerchandising(q, limit, img)
      res.status(200).json({ data: results })
    } catch (error) {
      console.error('[MerchandisingController] Search error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Tienda general pública — devuelve TODOS los items de BD con filtros opcionales.
   * GET /api/merchandising/all
   *   ?q=naruto          busca en titulo o animeTitulo
   *   ?categoria=figuras filtra por categoria
   *   ?anime=attack      filtra por anime
   *   ?page=1&limit=48
   */
  all = async (req: Request, res: Response): Promise<void> => {
    try {
      const q         = (req.query.q         as string) || ''
      const categoria = (req.query.categoria as string) || ''
      const anime     = (req.query.anime     as string) || ''
      const page      = Math.max(1, parseInt(req.query.page  as string) || 1)
      const limit     = Math.min(96, parseInt(req.query.limit as string) || 48)
      const skip      = (page - 1) * limit

      const where: any = {}

      // Filtrar por término de búsqueda (nombre de producto o de anime)
      if (q) {
        where.OR = [
          { titulo:      { contains: q, mode: 'insensitive' } },
          { animeTitulo: { contains: q, mode: 'insensitive' } },
        ]
      }

      // Filtrar por categoría
      if (categoria) {
        where.categoria = { equals: categoria, mode: 'insensitive' }
      }

      // Filtrar por anime
      if (anime) {
        where.animeTitulo = { contains: anime, mode: 'insensitive' }
      }

      const [items, total] = await Promise.all([
        prisma.merchandisingItem.findMany({
          where,
          orderBy: [
            { categoria: 'asc' },
            { creadoEn: 'desc' }
          ],
          skip,
          take: limit,
        }),
        prisma.merchandisingItem.count({ where }),
      ])

      res.json({
        data:  items,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      })
    } catch (error) {
      console.error('[MerchandisingController] All error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
