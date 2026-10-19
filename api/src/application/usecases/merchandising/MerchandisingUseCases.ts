import { IMerchandisingRepository } from '../../../domain/repositories/IMerchandisingRepository'
import { MerchandisingScraperService } from '../../services/merchandising/MerchandisingScraperService'
import { MangaVolumesProvider } from '../../services/merchandising/providers/MangaVolumesProvider'
import { ILogger, NoopLogger } from '../../ports/ILogger'
import { DomainError } from '../../../domain/errors/DomainError'

export class BuscarMerchandisingExterno {
  constructor(private readonly scraperService: MerchandisingScraperService) {}

  async execute(q: string, limit = 8, img?: string) {
    if (!q) throw new DomainError('Query parameter "q" is required', 400)
    return this.scraperService.searchMerchandising(q, limit, img)
  }
}

export class ListarMerchandisingTienda {
  private readonly logger: ILogger

  constructor(
    private readonly repo: IMerchandisingRepository,
    private readonly mangaProvider: MangaVolumesProvider,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  async execute(filters: {
    q?: string
    categoria?: string
    anime?: string
    page?: number
    limit?: number
  }) {
    const q = filters.q || ''
    const categoria = filters.categoria || ''
    const anime = filters.anime || ''
    const page = Math.max(1, filters.page || 1)
    const limit = Math.min(96, filters.limit || 48)
    const skip = (page - 1) * limit

    let [items, total] = await Promise.all([
      this.repo.buscar(q, categoria, anime, skip, limit),
      this.repo.contar(q, categoria, anime),
    ])

    if (categoria === 'mangas' && items.length === 0) {
      const searchTerm = q || anime || 'manga'
      this.logger.info(
        `[ListarMerchandisingTienda] Manga fallback → buscando "${searchTerm}" en Open Library`
      )

      try {
        const dynamicItems = await this.mangaProvider.searchProducts(searchTerm, limit)
        const mangaItems = dynamicItems.filter((it) => it.categoria === 'mangas')

        if (mangaItems.length > 0) {
          const inserted: typeof items = []
          for (const item of mangaItems) {
            const exists = await this.repo.findByUrl(item.url)
            if (!exists) {
              const created = await this.repo.create({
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
        this.logger.error({ err: fallbackErr }, '[ListarMerchandisingTienda] Manga fallback error:')
      }
    }

    return {
      data: items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
    }
  }
}

export class ObtenerMangasPorAnime {
  constructor(
    private readonly repo: IMerchandisingRepository,
    private readonly mangaProvider: MangaVolumesProvider
  ) {}

  async execute(anime: string, limit = 20) {
    if (!anime?.trim()) {
      throw new DomainError('Query parameter "anime" is required', 400)
    }

    const cappedLimit = Math.min(50, limit)
    const dbItems = await this.repo.findPorAnime(anime.trim(), 'mangas', cappedLimit)

    if (dbItems.length >= 5) {
      return { data: dbItems, source: 'db' }
    }

    const dynamicItems = await this.mangaProvider.searchProducts(anime.trim(), cappedLimit)
    const mangaItems = dynamicItems.filter((it) => it.categoria === 'mangas')

    const saved: typeof dbItems = [...dbItems]
    const existingUrls = new Set(dbItems.map((i) => i.url))

    for (const item of mangaItems) {
      if (existingUrls.has(item.url)) continue
      try {
        const created = await this.repo.create({
          animeTitulo: anime.trim().toLowerCase(),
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
        /* ignorar duplicados */
      }
    }

    return { data: saved.slice(0, cappedLimit), source: 'dynamic' }
  }
}

export class ObtenerTendenciasMerchandising {
  constructor(private readonly repo: IMerchandisingRepository) {}

  async execute() {
    const { figuras, mangas, ropa } = await this.repo.findTendencias()
    const tendencias = [...figuras]
    if (mangas[0]) tendencias.splice(2, 0, mangas[0])
    if (ropa[0]) tendencias.push(ropa[0])
    return { data: tendencias }
  }
}

export class AdminListarMerch {
  constructor(private readonly repo: IMerchandisingRepository) {}
  async execute(animeTitulo?: string) {
    return this.repo.buscar('', '', animeTitulo || '', 0, 1000)
  }
}

export class AdminCrearMerch {
  constructor(private readonly repo: IMerchandisingRepository) {}
  async execute(
    dto: import('../../../domain/repositories/IMerchandisingRepository').MerchandisingCreateDTO
  ) {
    return this.repo.create(dto)
  }
}

export class AdminActualizarMerch {
  constructor(private readonly repo: IMerchandisingRepository) {}
  async execute(
    id: string,
    dto: import('../../../domain/repositories/IMerchandisingRepository').MerchandisingUpdateDTO
  ) {
    return this.repo.update(id, dto)
  }
}

export class AdminEliminarMerch {
  constructor(private readonly repo: IMerchandisingRepository) {}
  async execute(id: string) {
    return this.repo.delete(id)
  }
}
