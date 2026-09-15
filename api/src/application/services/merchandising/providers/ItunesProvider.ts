import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider';

export class ItunesProvider implements MerchandisingProvider {
  readonly name = 'Apple Music (OST)';

  async searchProducts(query: string, limit: number = 2, fallbackImg?: string): Promise<MerchandisingItem[]> {
    try {
      // Limpiar query para buscar bandas sonoras
      const cleanQuery = query.replace(/figure|manga|poster/gi, '').trim() + ' soundtrack';
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&entity=album&limit=${limit}`;
      
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`iTunes responded with status ${response.status}`);
      }

      const data: any = await response.json();
      
      const items: MerchandisingItem[] = [];

      if (data && data.results) {
        for (const item of data.results) {
          items.push({
            titulo: item.collectionName,
            precio: `$${item.collectionPrice || 9.99}`,
            imagen: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '600x600bb') : '',
            url: item.collectionViewUrl,
            tienda: this.name,
            tipoCss: 'itemCD' // Reutilizamos nuestro estilo CSS para CDs
          });
        }
      }

      return items;
    } catch (error) {
      console.error(`[ItunesProvider] Error searching for ${query}:`, error);
      return [];
    }
  }
}
