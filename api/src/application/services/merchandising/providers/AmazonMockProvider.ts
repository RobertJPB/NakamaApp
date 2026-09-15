import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'

// Simulamos una base de datos de productos reales para la demo.
const REAL_PRODUCT_IMAGES: Record<string, string[]> = {
  default: [
    'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=400&q=80', // Generic Anime Fig
    'https://images.unsplash.com/photo-1612487528505-d2338264c821?w=400&q=80', // Generic Manga
    'https://images.unsplash.com/photo-1581022295087-35e593704911?w=400&q=80', // Generic Poster
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80', // Generic Artbook
    'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=400&q=80', // Generic Llavero
  ],
}

export class AmazonMockProvider implements MerchandisingProvider {
  readonly name = 'Amazon (Proxy)'

  async searchProducts(
    query: string,
    limit: number = 4,
    fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    // Simulamos latencia de red para demostrar la arquitectura asíncrona
    await new Promise((resolve) => setTimeout(resolve, 800))

    const q = encodeURIComponent(query)
    const titleKey = query.toLowerCase()

    let imgArray = REAL_PRODUCT_IMAGES.default
    for (const key of Object.keys(REAL_PRODUCT_IMAGES)) {
      if (titleKey.includes(key)) {
        imgArray = REAL_PRODUCT_IMAGES[key]
        break
      }
    }

    if (imgArray === REAL_PRODUCT_IMAGES.default && fallbackImg) {
      imgArray = [fallbackImg, fallbackImg, fallbackImg, fallbackImg, fallbackImg]
    }

    const allItems: MerchandisingItem[] = [
      {
        titulo: `Figura Coleccionable - ${query}`,
        precio: `$${(Math.random() * 50 + 20).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+figura`,
        tienda: this.name,
        imagen: imgArray[0],
        tipoCss: 'itemFigura',
      },
      {
        titulo: `Manga Oficial - Tomo 1`,
        precio: `$${(Math.random() * 5 + 8).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+manga`,
        tienda: this.name,
        imagen: imgArray[1],
        tipoCss: 'itemManga',
      },
      {
        titulo: `Póster HD Original`,
        precio: `$${(Math.random() * 10 + 5).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+poster`,
        tienda: this.name,
        imagen: imgArray[2],
        tipoCss: 'itemPoster',
      },
      {
        titulo: `Artbook & Ilustraciones`,
        precio: `$${(Math.random() * 20 + 25).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+artbook`,
        tienda: this.name,
        imagen: imgArray[3],
        tipoCss: 'itemArtbook',
      },
      {
        titulo: `Llavero de Colección`,
        precio: `$${(Math.random() * 5 + 5).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+llavero`,
        tienda: this.name,
        imagen: imgArray[4],
      },
    ]

    return allItems.slice(0, limit)
  }
}
