import { MerchandisingItem, MerchandisingProvider } from './MerchandisingProvider';
import { ItunesProvider } from './providers/ItunesProvider';
import { AmazonMockProvider } from './providers/AmazonMockProvider';
import { CrunchyrollMockProvider } from './providers/CrunchyrollMockProvider';

export class MerchandisingScraperService {
  private providers: MerchandisingProvider[] = [];

  constructor() {
    // Registrar proveedores activos
    this.providers.push(new AmazonMockProvider());
    this.providers.push(new CrunchyrollMockProvider());
    this.providers.push(new ItunesProvider());
  }

  /**
   * Busca productos de merchandising para un anime en todos los proveedores configurados.
   * @param animeTitle Título del anime
   * @param limit Total de ítems a devolver (aprox)
   */
  async searchMerchandising(animeTitle: string, limit: number = 8, img?: string): Promise<MerchandisingItem[]> {
    if (!animeTitle) return [];

    try {
      const itemsPerProvider = Math.ceil(limit / this.providers.length);
      const allResults: MerchandisingItem[] = [];

      // Ejecutar búsquedas en paralelo
      const searchPromises = this.providers.map(provider => {
        // Añadir términos genéricos para encontrar merch variado
        const searchQuery = `${animeTitle} anime figure manga`;
        return provider.searchProducts(searchQuery, itemsPerProvider, img);
      });

      const results = await Promise.allSettled(searchPromises);

      // Recopilar resultados exitosos
      results.forEach(result => {
        if (result.status === 'fulfilled') {
          allResults.push(...result.value);
        }
      });


      return allResults.slice(0, limit);
    } catch (error) {
      console.error('[MerchandisingScraperService] Global search error:', error);
      return [];
    }
  }

  private shuffleArray(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }
}
