import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'

// Imágenes de ropa genéricas y reales simuladas
const CLOTHING_IMAGES: Record<string, string[]> = {
  default: [
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&q=80', // Generic Hoodie
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80', // Generic T-Shirt
  ],
}

export class CrunchyrollMockProvider implements MerchandisingProvider {
  readonly name = 'Crunchyroll Store (Proxy)'

  async searchProducts(
    query: string,
    limit: number = 2,
    fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    await new Promise((resolve) => setTimeout(resolve, 600))

    const q = encodeURIComponent(query)
    const titleKey = query.toLowerCase()

    let imgArray = CLOTHING_IMAGES.default
    for (const key of Object.keys(CLOTHING_IMAGES)) {
      if (titleKey.includes(key)) {
        imgArray = CLOTHING_IMAGES[key]
        break
      }
    }

    if (imgArray === CLOTHING_IMAGES.default && fallbackImg) {
      imgArray = [fallbackImg, fallbackImg]
    }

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
