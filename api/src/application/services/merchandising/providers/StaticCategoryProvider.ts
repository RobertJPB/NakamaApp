import { MerchandisingItem, MerchandisingProvider } from '../MerchandisingProvider'
import { findMerchForTitle } from './MerchandisingImages'

export class StaticCategoryProvider implements MerchandisingProvider {
  readonly name = 'Nakama Shop'

  async searchProducts(query: string, limit: number = 4, fallbackImg?: string): Promise<MerchandisingItem[]> {
    // La query original viene en formato "AnimeTitle anime figure manga"
    // Extraemos solo el título del anime limpiando las palabras extra
    const title = query.replace(/anime figure manga/gi, '').trim()
    const urlTitle = encodeURIComponent(title)

    // Usaremos la API de Kitsu de nuevo pero internamente para las portadas si no hay fallbackImg
    // O si ya tenemos el fallbackImg (que pasaremos desde el frontend/backend), lo usamos directo.
    let posterUrl = fallbackImg || ''
    
    // Si no hay fallbackImg, podemos intentar buscarlo en kitsu (esto es solo un backup)
    if (!posterUrl) {
      try {
        const res = await fetch(`https://kitsu.io/api/edge/anime?filter[text]=${urlTitle}&sort=-userCount`)
        if (res.ok) {
          const data = await res.json() as any
          posterUrl = data?.data?.[0]?.attributes?.posterImage?.large || ''
        }
      } catch (e) {
        console.error('StaticCategoryProvider fallback kitsu fetch error', e)
      }
    }

    // Buscar portada de manga real (no usar el póster del anime para el manga)
    let mangaUrl = posterUrl
    try {
      const mangaRes = await fetch(`https://kitsu.io/api/edge/manga?filter[text]=${urlTitle}&sort=-userCount`)
      if (mangaRes.ok) {
        const mangaData = await mangaRes.json() as any
        if (mangaData?.data?.[0]?.attributes?.posterImage?.large) {
          mangaUrl = mangaData.data[0].attributes.posterImage.large
        }
      }
    } catch (e) {
      console.error('StaticCategoryProvider manga kitsu fetch error', e)
    }

    // Obtener imágenes reales específicas si existen en la BD (ej. AOT, Naruto)
    const realMerch = findMerchForTitle(title)

    const items: MerchandisingItem[] = [
      {
        titulo: `Mangas de ${title}`,
        precio: 'Ver en Amazon',
        imagen: mangaUrl,
        url: `https://www.amazon.com/s?k=${urlTitle}+manga+volume+1`,
        tienda: 'Amazon (Oficial)',
        tipoCss: 'itemManga'
      },
      {
        titulo: `Pósters y Arte Oficial`,
        precio: 'Ver en Amazon',
        imagen: posterUrl,
        url: `https://www.amazon.com/s?k=${urlTitle}+poster+oficial`,
        tienda: 'Amazon (Oficial)',
        tipoCss: 'itemPoster'
      },
      {
        titulo: `Figuras y Coleccionables`,
        precio: 'Ver en Amazon',
        imagen: realMerch.figura,
        url: `https://www.amazon.com/s?k=${urlTitle}+figure+good+smile`,
        tienda: 'Amazon (Oficial)',
        tipoCss: 'itemFigura'
      },
      {
        titulo: `Ropa y Accesorios`,
        precio: 'Ver Tienda',
        imagen: realMerch.sudadera,
        url: `https://store.crunchyroll.com/search?q=${urlTitle}`,
        tienda: 'Crunchyroll Store',
        tipoCss: 'itemCamiseta'
      }
    ]

    return items.slice(0, limit)
  }
}
