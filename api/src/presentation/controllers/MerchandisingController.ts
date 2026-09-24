import { Request, Response } from 'express'
import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService'
import { MangaVolumesProvider } from '../../application/services/merchandising/providers/MangaVolumesProvider'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const mangaProvider = new MangaVolumesProvider()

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
   *
   * Si categoria=mangas y no hay resultados en BD, hace fallback a Open Library.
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

      if (q) {
        where.OR = [
          { titulo:      { contains: q, mode: 'insensitive' } },
          { animeTitulo: { contains: q, mode: 'insensitive' } },
        ]
      }

      if (categoria) {
        where.categoria = { equals: categoria, mode: 'insensitive' }
      }

      if (anime) {
        where.animeTitulo = { contains: anime, mode: 'insensitive' }
      }

      let [items, total] = await Promise.all([
        prisma.merchandisingItem.findMany({
          where,
          orderBy: [
            // Categorías con nombre van primero (figuras, mangas, posters, ropa)
            // 'musica' va antes de null alfabéticamente, pero las ponemos al final
            // manualmente reordenando: primero no-musica, luego musica, luego null
            { categoria: { sort: 'asc', nulls: 'last' } },
            { creadoEn: 'desc' }
          ],
          skip,
          take: limit,
        }),
        prisma.merchandisingItem.count({ where }),
      ])

      // ── Fallback dinámico para mangas ────────────────────────────────────
      // Si se filtra por categoría 'mangas' y la BD no tiene resultados,
      // consultamos Open Library en tiempo real y los guardamos en BD para
      // la próxima vez.
      if (categoria === 'mangas' && items.length === 0) {
        const searchTerm = q || anime || 'manga'
        console.log(`[MerchandisingController] Manga fallback → buscando "${searchTerm}" en Open Library`)

        try {
          const dynamicItems = await mangaProvider.searchProducts(searchTerm, limit)
          const mangaItems = dynamicItems.filter(it => it.categoria === 'mangas')

          if (mangaItems.length > 0) {
            // Persistir en BD para acelerar futuras consultas
            const inserted: typeof items = []
            for (const item of mangaItems) {
              const exists = await prisma.merchandisingItem.findFirst({ where: { url: item.url } })
              if (!exists) {
                const created = await prisma.merchandisingItem.create({
                  data: {
                    animeTitulo: searchTerm.toLowerCase(),
                    titulo:      item.titulo,
                    precio:      item.precio || '',
                    imagenUrl:   item.imagen || '',
                    url:         item.url,
                    tienda:      item.tienda || 'Amazon',
                    categoria:   'mangas',
                  },
                })
                inserted.push(created)
              } else {
                inserted.push(exists)
              }
            }

            items = inserted.slice(skip, skip + limit)
            total = inserted.length
          }
        } catch (fallbackErr) {
          console.error('[MerchandisingController] Manga fallback error:', fallbackErr)
          // No relanzar — devolvemos array vacío con gracia
        }
      }

      res.json({
        data:  items,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      })
    } catch (error) {
      console.error('[MerchandisingController] All error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Búsqueda dinámica de volúmenes de manga para un anime específico.
   * GET /api/merchandising/mangas-por-anime?anime=Naruto&limit=20
   *
   * Útil para el perfil de anime: muestra sus mangas disponibles.
   * Siempre consulta Open Library + BD, fusiona y devuelve sin paginación.
   */
  mangasPorAnime = async (req: Request, res: Response): Promise<void> => {
    try {
      const anime = (req.query.anime as string)?.trim()
      const limit = Math.min(50, parseInt(req.query.limit as string) || 20)

      if (!anime) {
        res.status(400).json({ error: 'Query parameter "anime" is required' })
        return
      }

      // 1. Buscar en BD primero
      const dbItems = await prisma.merchandisingItem.findMany({
        where: {
          animeTitulo: { contains: anime, mode: 'insensitive' },
          categoria:   'mangas',
        },
        orderBy: { creadoEn: 'asc' },
        take: limit,
      })

      // 2. Si la BD tiene suficientes, los devolvemos
      if (dbItems.length >= 5) {
        res.json({ data: dbItems, source: 'db' })
        return
      }

      // 3. Fallback: Open Library en tiempo real
      const dynamicItems = await mangaProvider.searchProducts(anime, limit)
      const mangaItems   = dynamicItems.filter(it => it.categoria === 'mangas')

      // 4. Persistir nuevos en BD
      const saved: typeof dbItems = [...dbItems]
      const existingUrls = new Set(dbItems.map(i => i.url))

      for (const item of mangaItems) {
        if (existingUrls.has(item.url)) continue
        try {
          const created = await prisma.merchandisingItem.create({
            data: {
              animeTitulo: anime.toLowerCase(),
              titulo:      item.titulo,
              precio:      item.precio || '',
              imagenUrl:   item.imagen || '',
              url:         item.url,
              tienda:      item.tienda || 'Amazon',
              categoria:   'mangas',
            },
          })
          saved.push(created)
          existingUrls.add(item.url)
        } catch { /* ignorar duplicados de race condition */ }
      }

      res.json({ data: saved.slice(0, limit), source: 'dynamic' })
    } catch (error) {
      console.error('[MerchandisingController] MangasPorAnime error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Obtiene los productos en tendencia: 3 figuras, 1 manga, 1 ropa.
   * GET /api/merchandising/tendencias
   */
  tendencias = async (req: Request, res: Response): Promise<void> => {
    try {
      const [figuras, mangas, ropa] = await Promise.all([
        prisma.merchandisingItem.findMany({
          where: { categoria: 'figuras', imagenUrl: { not: null } },
          orderBy: { creadoEn: 'desc' },
          take: 3,
        }),
        prisma.merchandisingItem.findMany({
          where: { categoria: 'mangas', imagenUrl: { not: null } },
          orderBy: { creadoEn: 'desc' },
          take: 1,
        }),
        prisma.merchandisingItem.findMany({
          where: { categoria: 'ropa', imagenUrl: { not: null } },
          orderBy: { creadoEn: 'desc' },
          take: 1,
        }),
      ])

      // Interleave items (mix them up a bit)
      const tendencias = [...figuras]
      if (mangas[0]) tendencias.splice(1, 0, mangas[0]) // Put manga after 1st figure
      if (ropa[0]) tendencias.push(ropa[0]) // Put clothing at the end

      res.json({ data: tendencias })
    } catch (error) {
      console.error('[MerchandisingController] Tendencias error:', error)
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}

