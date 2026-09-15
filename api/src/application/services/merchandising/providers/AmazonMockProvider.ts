import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'
import { REAL_MERCH } from './MerchandisingImages'

export class AmazonMockProvider implements MerchandisingProvider {
  readonly name = 'Amazon (Proxy)'

  async searchProducts(
    query: string,
    limit: number = 4,
    fallbackImg?: string
  ): Promise<MerchandisingItem[]> {
    const q = encodeURIComponent(query);
    const titleKey = query.toLowerCase();

    // Obtener imágenes reales de productos físicos si existen en nuestra base de datos, 
    // sino usar fallback genérico
    const merch = (REAL_MERCH as any)[titleKey] || REAL_MERCH.default;

    let imgArray = [
      merch.figura,
      fallbackImg || '', // Manga se sobreescribirá con Kitsu
      fallbackImg || '', // Poster se sobreescribirá con Kitsu
      fallbackImg || '', // Artbook se sobreescribirá con Kitsu
      merch.llavero
    ];

    try {
      // Búsqueda dinámica en Kitsu SOLO para obtener Mangas y Posters (ya que son productos impresos 2D reales)
      const mUrl = `https://kitsu.io/api/edge/manga?filter[text]=${q}`;
      const aUrl = `https://kitsu.io/api/edge/anime?filter[text]=${q}`;
      
      const [mangaRes, animeRes] = await Promise.all([
        fetch(mUrl),
        fetch(aUrl)
      ]);

      if (mangaRes.ok && animeRes.ok) {
        const mangaData = await mangaRes.json() as any;
        const animeData = await animeRes.json() as any;
        
        const mangaCover = mangaData?.data?.[0]?.attributes?.posterImage?.original || fallbackImg || '';
        const artbookCover = mangaData?.data?.[1]?.attributes?.posterImage?.original || fallbackImg || '';
        const animePoster = animeData?.data?.[0]?.attributes?.posterImage?.original || fallbackImg || '';

        // Combinar figuras reales con mangas/posters reales de Kitsu
        imgArray = [
          merch.figura, // Figura REAL
          mangaCover,   // Manga REAL (portada original)
          animePoster,  // Poster REAL (arte oficial)
          artbookCover, // Artbook REAL (portada original)
          merch.llavero // Llavero REAL
        ];
      }
    } catch (e) {
      console.error('[AmazonMockProvider] Error fetching dynamic images:', e);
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
