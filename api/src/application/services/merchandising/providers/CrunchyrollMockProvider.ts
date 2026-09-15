import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'
import { REAL_MERCH } from './MerchandisingImages'

export class CrunchyrollMockProvider implements MerchandisingProvider {
  readonly name = 'Crunchyroll Store (Proxy)'

  async searchProducts(
    query: string,
    limit: number = 2,
    _fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    const q = encodeURIComponent(query);
    const titleKey = query.toLowerCase();
    
    const merch = (REAL_MERCH as any)[titleKey] || REAL_MERCH.default;

    const imgArray = [merch.sudadera, merch.camiseta];

    const allItems: MerchandisingItem[] = [
      {
        titulo: `Sudadera Exclusiva - ${query}`,
        precio: `$${(Math.random() * 20 + 40).toFixed(2)}`,
        url: `https://store.crunchyroll.com/search?q=${q}+hoodie`,
        tienda: this.name,
        imagen: imgArray[0],
        tipoCss: 'itemSudadera',
      },
      {
        titulo: `Camiseta Oficial - ${query}`,
        precio: `$${(Math.random() * 10 + 20).toFixed(2)}`,
        url: `https://store.crunchyroll.com/search?q=${q}+shirt`,
        tienda: this.name,
        imagen: imgArray[1],
        tipoCss: 'itemCamiseta',
      },
    ]

    return allItems.slice(0, limit)
  }
}
