// Base de datos de imágenes de productos reales para dar una experiencia "profesional y coherente"
// Dado que no podemos hacer scraping directo a Amazon/Crunchyroll por bloqueos de bots (Cloudflare),
// almacenamos aquí enlaces a imágenes en S3 de productos físicos reales.

export const REAL_MERCH = {
  'attack on titan': {
    figura: 'https://m.media-amazon.com/images/I/317ANRfD2hL._SL500_.jpg', // Levi Grandista
    llavero: 'https://m.media-amazon.com/images/I/61tndFceqoL._AC_SL1500_.jpg', // Levi action
    sudadera: 'https://m.media-amazon.com/images/I/61EkvBBGNgL._AC_SL1500_.jpg', // Cloak/Hoodie
    camiseta: 'https://m.media-amazon.com/images/I/B1pppR4gVKL._CLa%7C2140%2C2000%7C81xxj6ZFZYL.png%7C0%2C0%2C2140%2C2000%2B0.0%2C0.0%2C2140.0%2C2000.0_AC_SL1500_.png' // Shirt
  },
  'shingeki no kyojin': {
    figura: 'https://m.media-amazon.com/images/I/317ANRfD2hL._SL500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/61tndFceqoL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61EkvBBGNgL._AC_SL1500_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/B1pppR4gVKL._CLa%7C2140%2C2000%7C81xxj6ZFZYL.png%7C0%2C0%2C2140%2C2000%2B0.0%2C0.0%2C2140.0%2C2000.0_AC_SL1500_.png'
  },
  'naruto': {
    figura: 'https://m.media-amazon.com/images/I/61aJ-T6w-pL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/51BqjU0n4DL._AC_SL1000_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61xO5B8x4-L._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61H6iV6x9SL._AC_UX679_.jpg'
  },
  'one piece': {
    figura: 'https://m.media-amazon.com/images/I/61T0fB+c5fL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/71Y+R6-f3HL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61H0H-w6R3L._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61L-t6-c9-L._AC_UX679_.jpg'
  },
  default: {
    figura: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=400&q=80',
    llavero: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?w=400&q=80',
    sudadera: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&q=80',
    camiseta: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80'
  }
}
