import { logger } from '../../utils/logger'
import { Request, Response } from 'express'
import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService'
import { MangaVolumesProvider } from '../../application/services/merchandising/providers/MangaVolumesProvider'
import { IMerchandisingRepository } from '../../domain/repositories/IMerchandisingRepository'

export class MerchandisingController {
  constructor(
    private readonly merchandisingService: MerchandisingScraperService,
    private readonly mangaProvider: MangaVolumesProvider,
    private readonly merchandisingDataService: IMerchandisingRepository
  ) {}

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
      logger.error({ err: error }, '[MerchandisingController] Search error:')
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
      const q = (req.query.q as string) || ''
      const categoria = (req.query.categoria as string) || ''
      const anime = (req.query.anime as string) || ''
      const page = Math.max(1, parseInt(req.query.page as string) || 1)
      const limit = Math.min(96, parseInt(req.query.limit as string) || 48)
      const skip = (page - 1) * limit

      let [items, total] = await Promise.all([
        this.merchandisingDataService.buscar(q, categoria, anime, skip, limit),
        this.merchandisingDataService.contar(q, categoria, anime),
      ])

      // ── Fallback dinámico para mangas ────────────────────────────────────
      // Si se filtra por categoría 'mangas' y la BD no tiene resultados,
      // consultamos Open Library en tiempo real y los guardamos en BD para
      // la próxima vez.
      if (categoria === 'mangas' && items.length === 0) {
        const searchTerm = q || anime || 'manga'
        logger.info(
          `[MerchandisingController] Manga fallback → buscando "${searchTerm}" en Open Library`
        )

        try {
          const dynamicItems = await this.mangaProvider.searchProducts(searchTerm, limit)
          const mangaItems = dynamicItems.filter((it) => it.categoria === 'mangas')

          if (mangaItems.length > 0) {
            // Persistir en BD para acelerar futuras consultas
            const inserted: typeof items = []
            for (const item of mangaItems) {
              const exists = await this.merchandisingDataService.findByUrl(item.url)
              if (!exists) {
                const created = await this.merchandisingDataService.create({
                  animeTitulo: searchTerm.toLowerCase(),
                  titulo: item.titulo,
                  precio: item.precio ? String(item.precio) : undefined,
                  imagenUrl: item.imagen || '',
                  url: item.url,
                  tienda: item.tienda || 'Amazon',
                  categoria: 'mangas',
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
          logger.error({ err: fallbackErr }, '[MerchandisingController] Manga fallback error:')
          // No relanzar — devolvemos array vacío con gracia
        }
      }

      res.json({
        data: items,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      })
    } catch (error) {
      logger.error({ err: error }, '[MerchandisingController] All error:')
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
      const dbItems = await this.merchandisingDataService.findPorAnime(anime, 'mangas', limit)

      // 2. Si la BD tiene suficientes, los devolvemos
      if (dbItems.length >= 5) {
        res.json({ data: dbItems, source: 'db' })
        return
      }

      // 3. Fallback: Open Library en tiempo real
      const dynamicItems = await this.mangaProvider.searchProducts(anime, limit)
      const mangaItems = dynamicItems.filter((it) => it.categoria === 'mangas')

      // 4. Persistir nuevos en BD
      const saved: typeof dbItems = [...dbItems]
      const existingUrls = new Set(dbItems.map((i) => i.url))

      for (const item of mangaItems) {
        if (existingUrls.has(item.url)) continue
        try {
          const created = await this.merchandisingDataService.create({
            animeTitulo: anime.toLowerCase(),
            titulo: item.titulo,
            precio: item.precio ? String(item.precio) : undefined,
            imagenUrl: item.imagen || '',
            url: item.url,
            tienda: item.tienda || 'Amazon',
            categoria: 'mangas',
          })
          saved.push(created)
          existingUrls.add(item.url)
        } catch {
          /* ignorar duplicados de race condition */
        }
      }

      res.json({ data: saved.slice(0, limit), source: 'dynamic' })
    } catch (error) {
      logger.error({ err: error }, '[MerchandisingController] MangasPorAnime error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }

  /**
   * Obtiene los productos en tendencia: 4 figuras, 1 manga, 1 ropa (6 en total para simetría).
   * GET /api/merchandising/tendencias
   */
  tendencias = async (req: Request, res: Response): Promise<void> => {
    try {
      const { figuras, mangas, ropa } = await this.merchandisingDataService.findTendencias()

      // Interleave items (mix them up a bit)
      const tendencias = [...figuras]
      if (mangas[0]) tendencias.splice(2, 0, mangas[0]) // Put manga in the middle
      if (ropa[0]) tendencias.push(ropa[0]) // Put clothing at the end

      res.json({ data: tendencias })
    } catch (error) {
      logger.error({ err: error }, '[MerchandisingController] Tendencias error:')
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}
