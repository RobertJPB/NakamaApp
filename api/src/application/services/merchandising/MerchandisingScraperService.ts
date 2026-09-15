import { MerchandisingItem, MerchandisingProvider } from './MerchandisingProvider'
import { ItunesProvider } from './providers/ItunesProvider'
import { EbayProvider } from './providers/EbayProvider'

export class MerchandisingScraperService {
  private providers: MerchandisingProvider[] = []

  constructor() {
    // Registrar proveedores reales (cero mocks)
    this.providers.push(new EbayProvider())
    this.providers.push(new ItunesProvider())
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
      const itemsPerProvider = Math.ceil(limit / this.providers.length)
      const allResults: MerchandisingItem[] = []

      // Ejecutar búsquedas específicas para asegurar variedad y realismo
      const queries = [
        `${animeTitle} figure anime`,
        `${animeTitle} shirt hoodie`,
        `${animeTitle} manga volume 1`
      ]
      
      const searchPromises = queries.map(q => {
        // Find eBay provider
        const ebay = this.providers.find(p => p.name === 'eBay')
        return ebay ? ebay.searchProducts(q, 2, img) : Promise.resolve([])
      })
      
      const itunes = this.providers.find(p => p.name === 'Apple Music')
      if (itunes) searchPromises.push(itunes.searchProducts(animeTitle, 2))

      const results = await Promise.allSettled(searchPromises)

      // Recopilar resultados exitosos
      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          allResults.push(...result.value)
        }
      })

      return allResults.slice(0, limit)
    } catch (error) {
      console.error('[MerchandisingScraperService] Global search error:', error)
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
