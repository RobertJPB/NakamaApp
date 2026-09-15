import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider';

// Imágenes de ropa genéricas y reales simuladas
const CLOTHING_IMAGES: Record<string, string[]> = {
  'shingeki no kyojin': [
    'https://m.media-amazon.com/images/I/61k1qO1z-DL._AC_UX679_.jpg', // Sudadera / Hoodie
    'https://m.media-amazon.com/images/I/61oI72rR3QL._AC_UX679_.jpg', // Camiseta
  ],
  'attack on titan': [
    'https://m.media-amazon.com/images/I/61k1qO1z-DL._AC_UX679_.jpg', // Sudadera / Hoodie
    'https://m.media-amazon.com/images/I/61oI72rR3QL._AC_UX679_.jpg', // Camiseta
  ],
  'jujutsu kaisen': [
    'https://m.media-amazon.com/images/I/51rR5p+u7TL._AC_UX679_.jpg', // Hoodie
    'https://m.media-amazon.com/images/I/61+D60Dxy3L._AC_UX679_.jpg', // Camiseta
  ],
  'naruto': [
    'https://m.media-amazon.com/images/I/61m1hI83i9L._AC_UX679_.jpg', // Hoodie
    'https://m.media-amazon.com/images/I/61y8nQ3W0CL._AC_UX679_.jpg', // Camiseta
  ],
  'one piece': [
    'https://m.media-amazon.com/images/I/71R2QZIfn2L._AC_UX679_.jpg', // Hoodie
    'https://m.media-amazon.com/images/I/51R+P8NnSdL._AC_UX679_.jpg', // Camiseta
  ],
  'dragon ball': [
    'https://m.media-amazon.com/images/I/61oI72rR3QL._AC_UX679_.jpg', // Hoodie (reused placeholder)
    'https://m.media-amazon.com/images/I/61k1qO1z-DL._AC_UX679_.jpg', // Camiseta (reused placeholder)
  ],
  'default': [
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&q=80', // Generic Hoodie
    'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80', // Generic T-Shirt
  ]
}

export class CrunchyrollMockProvider implements MerchandisingProvider {
  readonly name = 'Crunchyroll Store (Proxy)';

  async searchProducts(query: string, limit: number = 2, fallbackImg?: string): Promise<MerchandisingItem[]> {
    await new Promise(resolve => setTimeout(resolve, 600));

    const q = encodeURIComponent(query);
    const titleKey = query.toLowerCase();
    
    let imgArray = CLOTHING_IMAGES.default;
    for (const key of Object.keys(CLOTHING_IMAGES)) {
      if (titleKey.includes(key)) {
        imgArray = CLOTHING_IMAGES[key];
        break;
      }
    }

    if (imgArray === CLOTHING_IMAGES.default && fallbackImg) {
      imgArray = [fallbackImg, fallbackImg];
    }

    const allItems: MerchandisingItem[] = [
      {
        titulo: `Sudadera Exclusiva - ${query}`,
        precio: `$${(Math.random() * 20 + 40).toFixed(2)}`,
        url: `https://store.crunchyroll.com/search?q=${q}+hoodie`,
        tienda: this.name,
        imagen: imgArray[0],
        tipoCss: 'itemSudadera'
      },
      {
        titulo: `Camiseta Oficial - ${query}`,
        precio: `$${(Math.random() * 10 + 20).toFixed(2)}`,
        url: `https://store.crunchyroll.com/search?q=${q}+shirt`,
        tienda: this.name,
        imagen: imgArray[1],
        tipoCss: 'itemCamiseta'
      }
    ];

    return allItems.slice(0, limit);
  }
}
