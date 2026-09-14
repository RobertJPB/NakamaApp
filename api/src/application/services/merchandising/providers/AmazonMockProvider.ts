import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider';

// Simulamos una base de datos de productos reales para la demo. 
const REAL_PRODUCT_IMAGES: Record<string, string[]> = {
  'shingeki no kyojin': [
    'https://m.media-amazon.com/images/I/61Kxg4aLpwL._AC_SX679_.jpg', // Figura
    'https://m.media-amazon.com/images/I/81xHnC6uPqL._SY466_.jpg', // Manga
    'https://m.media-amazon.com/images/I/71r-88hG0lL._AC_SX679_.jpg', // Poster
    'https://m.media-amazon.com/images/I/81tB2OqfCIL._AC_SX679_.jpg', // Artbook
    'https://m.media-amazon.com/images/I/51wN8Q-y2kL._AC_SX679_.jpg', // Llavero
  ],
  'jujutsu kaisen': [
    'https://m.media-amazon.com/images/I/61y8B3T6uEL._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/81uF4aI+r3L._SY466_.jpg',
    'https://m.media-amazon.com/images/I/71s6VwNf6oL._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/81zD2sD+e3L._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/61Yh8M2j5bL._AC_SX679_.jpg',
  ],
  'default': [
    'https://m.media-amazon.com/images/I/71+Z3R2702L._AC_SX679_.jpg', // Generic Anime Fig
    'https://m.media-amazon.com/images/I/81Z1zD781YL._SY466_.jpg', // Generic Manga
    'https://m.media-amazon.com/images/I/71hO3Jp+jWL._AC_SX679_.jpg', // Generic Poster
    'https://m.media-amazon.com/images/I/81y+O8C9kUL._AC_SX679_.jpg', // Generic Artbook
    'https://m.media-amazon.com/images/I/61nN4c7h3qL._AC_SX679_.jpg', // Generic Llavero
  ]
}

export class AmazonMockProvider implements MerchandisingProvider {
  readonly name = 'Amazon (Proxy)';

  async searchProducts(query: string, limit: number = 4): Promise<MerchandisingItem[]> {
    // Simulamos latencia de red para demostrar la arquitectura asíncrona
    await new Promise(resolve => setTimeout(resolve, 800));

    const q = encodeURIComponent(query);
    const titleKey = query.toLowerCase();
    
    let imgArray = REAL_PRODUCT_IMAGES.default;
    for (const key of Object.keys(REAL_PRODUCT_IMAGES)) {
      if (titleKey.includes(key)) {
        imgArray = REAL_PRODUCT_IMAGES[key];
        break;
      }
    }

    const allItems: MerchandisingItem[] = [
      {
        titulo: `Figura Coleccionable - ${query}`,
        precio: `$${(Math.random() * 50 + 20).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+figura`,
        tienda: this.name,
        imagen: imgArray[0],
      },
      {
        titulo: `Manga Oficial - Tomo 1`,
        precio: `$${(Math.random() * 5 + 8).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+manga`,
        tienda: this.name,
        imagen: imgArray[1],
      },
      {
        titulo: `Póster HD Original`,
        precio: `$${(Math.random() * 10 + 5).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+poster`,
        tienda: this.name,
        imagen: imgArray[2],
      },
      {
        titulo: `Artbook & Ilustraciones`,
        precio: `$${(Math.random() * 20 + 25).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+artbook`,
        tienda: this.name,
        imagen: imgArray[3],
      },
      {
        titulo: `Llavero de Colección`,
        precio: `$${(Math.random() * 5 + 5).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+llavero`,
        tienda: this.name,
        imagen: imgArray[4],
      }
    ];

    return allItems.slice(0, limit);
  }
}
