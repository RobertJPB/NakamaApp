import { ILogger, NoopLogger } from '../../ports/ILogger'
import { MerchandisingItem, MerchandisingProvider } from './MerchandisingProvider'
import { ItunesProvider } from './providers/ItunesProvider'
import { StaticCategoryProvider } from './providers/StaticCategoryProvider'
import { MangaVolumesProvider } from './providers/MangaVolumesProvider'
import { IMerchandisingRepository } from '../../../domain/repositories/IMerchandisingRepository'

export class MerchandisingScraperService {
  private providers: MerchandisingProvider[] = []
  private readonly logger: ILogger

  constructor(
    merchandisingRepo?: IMerchandisingRepository,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
    // Registrar proveedor de categorías y Apple Music
    this.providers.push(new StaticCategoryProvider(merchandisingRepo, this.logger))
    this.providers.push(new ItunesProvider(this.logger))
    // Proveedor de volúmenes de manga automáticos (Open Library + Amazon links)
    this.providers.push(new MangaVolumesProvider(this.logger))
  }

  /**
   * Busca productos de merchandising para un anime en todos los proveedores configurados.
   * @param animeTitle Título del anime
   * @param limit Total de ítems a devolver (aprox)
   */
  async searchMerchandising(
    animeTitle: string,
    limit: number = 8,
    img?: string
  ): Promise<MerchandisingItem[]> {
    if (!animeTitle) return []

    try {
      const allResults: MerchandisingItem[] = []

      // Ejecutar búsqueda genérica (el StaticCategoryProvider devuelve las categorías fijas)
      const searchPromises = this.providers.map((provider) => {
        const searchQuery = `${animeTitle} anime figure manga`
        return provider.searchProducts(searchQuery, limit, img)
      })

      const results = await Promise.allSettled(searchPromises)

      // Recopilar resultados exitosos
      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          allResults.push(...result.value)
        }
      })

      return allResults
    } catch (error) {
      this.logger.error({ err: error }, '[MerchandisingScraperService] Global search error:')
      return []
    }
  }

  private shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[array[i], array[j]] = [array[j], array[i]]
    }
  }
}
