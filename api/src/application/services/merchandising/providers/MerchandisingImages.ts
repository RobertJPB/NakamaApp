import { MerchandisingItem } from './MerchandisingProvider'

export interface AnimeMerchCatalog {
  keywords: string[]
  mangas: MerchandisingItem[]
  posters: MerchandisingItem[]
  figuras: MerchandisingItem[]
  ropa: MerchandisingItem[]
}

// Aquí puedes añadir todos los productos manualmente. Solo busca las imágenes, pon el título y el enlace.
export const REAL_MERCH_CATALOG: AnimeMerchCatalog[] = [
  {
    keywords: ['attack on titan', 'shingeki', 'aot', 'kyojin'],
    mangas: [
      { titulo: 'Attack on Titan Box Set 1', precio: '$43.99', imagen: 'https://m.media-amazon.com/images/I/719h1E3t8hL._SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'mangas' },
      { titulo: 'Attack on Titan Omnibus 1', precio: '$19.99', imagen: 'https://m.media-amazon.com/images/I/81h89rGqbdL._SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'mangas' }
    ],
    posters: [
      { titulo: 'Póster Oficial Temporada Final', precio: '$14.99', imagen: 'https://m.media-amazon.com/images/I/71R2D+v63BL._AC_SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'posters' }
    ],
    figuras: [
      { titulo: 'Eren Yeager Pop Up Parade', precio: '$35.00', imagen: 'https://m.media-amazon.com/images/I/317ANRfD2hL._SL500_.jpg', url: 'https://amazon.com', tienda: 'Good Smile', categoria: 'figuras' }
    ],
    ropa: [
      { titulo: 'Sudadera Legión de Reconocimiento', precio: '$49.99', imagen: 'https://m.media-amazon.com/images/I/61EkvBBGNgL._AC_SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'ropa' },
      { titulo: 'Camiseta Oficial AOT', precio: '$25.00', imagen: 'https://m.media-amazon.com/images/I/B1pppR4gVKL._AC_SL1500_.png', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'ropa' }
    ]
  },
  {
    keywords: ['naruto', 'boruto', 'shippuden'],
    mangas: [
      { titulo: 'Naruto Box Set 1', precio: '$129.99', imagen: 'https://m.media-amazon.com/images/I/81v7qI6ZfCL._SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'mangas' }
    ],
    posters: [
      { titulo: 'Póster Naruto Team 7', precio: '$12.99', imagen: 'https://m.media-amazon.com/images/I/71qK8XbJ0yL._AC_SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'posters' }
    ],
    figuras: [
      { titulo: 'Naruto Uzumaki S.H.Figuarts', precio: '$45.00', imagen: 'https://m.media-amazon.com/images/I/61aJ-T6w-pL._AC_SL1500_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'figuras' }
    ],
    ropa: [
      { titulo: 'Sudadera Akatsuki', precio: '$45.00', imagen: 'https://m.media-amazon.com/images/I/61xO5B8x4-L._AC_UX679_.jpg', url: 'https://amazon.com', tienda: 'Amazon', categoria: 'ropa' }
    ]
  }
]

export const findMerchForTitle = (title: string): AnimeMerchCatalog | null => {
  const t = title.toLowerCase()
  for (const catalog of REAL_MERCH_CATALOG) {
    if (catalog.keywords.some((kw) => t.includes(kw))) {
      return catalog
    }
  }
  return null
}
