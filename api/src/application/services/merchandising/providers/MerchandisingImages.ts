// Base de datos de imágenes de productos reales para dar una experiencia "profesional y coherente"
// Dado que no podemos hacer scraping directo a Amazon/Crunchyroll por bloqueos de bots (Cloudflare),
// almacenamos aquí enlaces a imágenes en S3/Amazon de productos físicos reales.

export const REAL_MERCH = [
  {
    keywords: ['attack on titan', 'shingeki', 'aot', 'kyojin'],
    figura: 'https://m.media-amazon.com/images/I/317ANRfD2hL._SL500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/61tndFceqoL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61EkvBBGNgL._AC_SL1500_.jpg',
    camiseta:
      'https://m.media-amazon.com/images/I/B1pppR4gVKL._CLa%7C2140%2C2000%7C81xxj6ZFZYL.png%7C0%2C0%2C2140%2C2000%2B0.0%2C0.0%2C2140.0%2C2000.0_AC_SL1500_.png',
  },
  {
    keywords: ['naruto', 'boruto', 'shippuden'],
    figura: 'https://m.media-amazon.com/images/I/61aJ-T6w-pL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/51BqjU0n4DL._AC_SL1000_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61xO5B8x4-L._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61H6iV6x9SL._AC_UX679_.jpg',
  },
  {
    keywords: ['one piece', 'luffy', 'zoro'],
    figura: 'https://m.media-amazon.com/images/I/61T0fB+c5fL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/71Y+R6-f3HL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61H0H-w6R3L._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61L-t6-c9-L._AC_UX679_.jpg',
  },
  {
    keywords: ['demon slayer', 'kimetsu', 'tanjiro', 'nezuko'],
    figura: 'https://m.media-amazon.com/images/I/61xXG748sNL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/618x+4O+T3L._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61q3rO-k8rL._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61sI+-pT1YL._AC_UX679_.jpg',
  },
  {
    keywords: ['jujutsu kaisen', 'jjk', 'gojo', 'itadori'],
    figura: 'https://m.media-amazon.com/images/I/61C2rP60Z-L._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/61o68s39R1L._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61q-E73p3nL._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61Vd1FpP0pL._AC_UX679_.jpg',
  },
  {
    keywords: ['dragon ball', 'goku', 'dbz', 'vegeta'],
    figura: 'https://m.media-amazon.com/images/I/61e86N8B2kL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/61-7iV+yRPL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/71W4T6j3f8L._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/71+Fq8xH+iL._AC_UX679_.jpg',
  },
  {
    keywords: ['my hero academia', 'boku no hero', 'deku'],
    figura: 'https://m.media-amazon.com/images/I/71kX1N38vHL._AC_SL1500_.jpg',
    llavero: 'https://m.media-amazon.com/images/I/61r59D2+tUL._AC_SL1500_.jpg',
    sudadera: 'https://m.media-amazon.com/images/I/61wL3j3x+vL._AC_UX679_.jpg',
    camiseta: 'https://m.media-amazon.com/images/I/61r3-l+3j+L._AC_UX679_.jpg',
  },
]

export const DEFAULT_MERCH = {
  // Good quality generic anime merch placeholders (e.g. Nendoroid box, generic anime streetwear)
  figura: 'https://m.media-amazon.com/images/I/71X42tG244L._AC_SL1500_.jpg', // Generic cool anime figure (Miku)
  llavero: 'https://m.media-amazon.com/images/I/61q8N5xH5+L._AC_SL1200_.jpg', // Generic anime keychain bundle
  sudadera: 'https://m.media-amazon.com/images/I/71g0cO1m1TL._AC_UX679_.jpg', // Generic anime aesthetic hoodie
  camiseta: 'https://m.media-amazon.com/images/I/61n1+l3oTmL._AC_UX679_.jpg', // Generic anime aesthetic shirt
}

export const findMerchForTitle = (title: string) => {
  const t = title.toLowerCase()
  for (const merch of REAL_MERCH) {
    if (merch.keywords.some((kw) => t.includes(kw))) {
      return merch
    }
  }
  return DEFAULT_MERCH
}
