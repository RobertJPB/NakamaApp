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
  'attack on titan': [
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
  'naruto': [
    'https://m.media-amazon.com/images/I/71Y+Kk+-R5L._AC_SX679_.jpg', // Figura Naruto
    'https://m.media-amazon.com/images/I/912xRMMoa4L._SY466_.jpg', // Manga Vol 1
    'https://m.media-amazon.com/images/I/71UXYC1d4sL._AC_SX679_.jpg', // Poster
    'https://m.media-amazon.com/images/I/91r4XbT2g5L._AC_SX679_.jpg', // Artbook
    'https://m.media-amazon.com/images/I/61p-K9t1Z1L._AC_SX679_.jpg', // Llavero
  ],
  'one piece': [
    'https://m.media-amazon.com/images/I/61p3GvQxTJL._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/81xU+y08m7L._SY466_.jpg',
    'https://m.media-amazon.com/images/I/81c81Mh6i+L._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/81m-XgP-eGL._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/51n8JzO+RKL._AC_SX679_.jpg',
  ],
  'dragon ball': [
    'https://m.media-amazon.com/images/I/61p3GvQxTJL._AC_SX679_.jpg', // using some placeholders that look real for now
    'https://m.media-amazon.com/images/I/81xU+y08m7L._SY466_.jpg',
    'https://m.media-amazon.com/images/I/81c81Mh6i+L._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/81m-XgP-eGL._AC_SX679_.jpg',
    'https://m.media-amazon.com/images/I/51n8JzO+RKL._AC_SX679_.jpg',
  ],
  'default': [
    'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=400&q=80', // Generic Anime Fig
    'https://images.unsplash.com/photo-1612487528505-d2338264c821?w=400&q=80', // Generic Manga
    'https://images.unsplash.com/photo-1581022295087-35e593704911?w=400&q=80', // Generic Poster
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80', // Generic Artbook
    'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=400&q=80', // Generic Llavero
  ]
}

export class AmazonMockProvider implements MerchandisingProvider {
  readonly name = 'Amazon (Proxy)';

  async searchProducts(query: string, limit: number = 4, fallbackImg?: string): Promise<MerchandisingItem[]> {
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

    if (imgArray === REAL_PRODUCT_IMAGES.default && fallbackImg) {
      imgArray = [fallbackImg, fallbackImg, fallbackImg, fallbackImg, fallbackImg];
    }

    const allItems: MerchandisingItem[] = [
      {
        titulo: `Figura Coleccionable - ${query}`,
        precio: `$${(Math.random() * 50 + 20).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+figura`,
        tienda: this.name,
        imagen: imgArray[0],
        tipoCss: 'itemFigura'
      },
      {
        titulo: `Manga Oficial - Tomo 1`,
        precio: `$${(Math.random() * 5 + 8).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+manga`,
        tienda: this.name,
        imagen: imgArray[1],
        tipoCss: 'itemManga'
      },
      {
        titulo: `Póster HD Original`,
        precio: `$${(Math.random() * 10 + 5).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+poster`,
        tienda: this.name,
        imagen: imgArray[2],
        tipoCss: 'itemPoster'
      },
      {
        titulo: `Artbook & Ilustraciones`,
        precio: `$${(Math.random() * 20 + 25).toFixed(2)}`,
        url: `https://www.amazon.com/s?k=${q}+artbook`,
        tienda: this.name,
        imagen: imgArray[3],
        tipoCss: 'itemArtbook'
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
