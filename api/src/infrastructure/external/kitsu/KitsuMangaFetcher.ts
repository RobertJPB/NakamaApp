import { mapKitsuToManga } from './KitsuMapper'
import { translateText, responseCache, KITSU_URL } from './KitsuUtils'
import { logger } from '../../../config/logger'

export class KitsuMangaFetcher {
  async buscarMangas(
    busqueda: string,
    pagina: number = 1,
    perPage: number = 20
  ): Promise<{
    pageInfo?: { total: number; currentPage: number; lastPage: number }
    mangas: any[]
  }> {
    const cacheKey = `kitsu_search_manga_${busqueda}_${pagina}_${perPage}`
    const cached = responseCache.get(cacheKey)
    if (cached) return cached

    const offset = (pagina - 1) * perPage
    let url = `${KITSU_URL}/manga?page[limit]=${perPage}&page[offset]=${offset}`
    if (busqueda) {
      url += `&filter[text]=${encodeURIComponent(busqueda)}`
    }

    try {
      const res = await fetch(url, { headers: { Accept: 'application/vnd.api+json' } })
      if (!res.ok) throw new Error('Error al buscar manga en Kitsu')

      const data = (await res.json()) as any
      const mangas = data.data.map(mapKitsuToManga)

      const pageInfo = {
        total: data.meta?.count || 0,
        currentPage: pagina,
        lastPage: Math.ceil((data.meta?.count || 0) / perPage),
      }

      const result = { pageInfo, mangas }
      responseCache.set(cacheKey, result)
      return result
    } catch (e) {
      logger.error(e)
      return { mangas: [] }
    }
  }

  async obtenerDetalleManga(externalId: string): Promise<{
    manga: any
    generos?: string[]
    personajes: any[]
  }> {
    const cacheKey = `kitsu_detail_manga_${externalId}`
    const cached = responseCache.get(cacheKey)
    if (cached) {
      if (cached.manga && !cached.manga.sinopsisTraducida && cached.manga.sinopsis) {
        translateText(cached.manga.sinopsis).then((t) => {
          if (t) {
            cached.manga.sinopsis = t
            cached.manga.sinopsisTraducida = true
            responseCache.set(cacheKey, cached)
          }
        })
      }
      return cached
    }

    try {
      const res = await fetch(
        `${KITSU_URL}/manga/${externalId}?include=categories,characters.character`,
        { headers: { Accept: 'application/vnd.api+json' } }
      )

      if (!res.ok) throw new Error(`Error Kitsu (Manga) ${res.status}`)

      const data = (await res.json()) as any
      const manga = mapKitsuToManga(data.data)

      const includes = data.included || []
      const categorias = includes
        .filter((inc: any) => inc.type === 'categories')
        .map((c: any) => c.attributes.title)

      const chars = includes
        .filter((inc: any) => inc.type === 'characters')
        .map((c: any) => ({
          externalId: c.id,
          nombre: c.attributes?.canonicalName || c.attributes?.name,
          imagenUrl: c.attributes?.image?.original || undefined,
          rol: undefined,
        }))
        .filter((c: any) => c.nombre && c.imagenUrl)

      if (manga.sinopsis) {
        translateText(manga.sinopsis as string).then((t) => {
          if (t) {
            manga.sinopsis = t
            manga.sinopsisTraducida = true
            const cachedNow = responseCache.get(cacheKey)
            if (cachedNow) {
              cachedNow.manga.sinopsis = t
              cachedNow.manga.sinopsisTraducida = true
              responseCache.set(cacheKey, cachedNow)
            }
          }
        })
      }

      const result = {
        manga,
        generos: categorias,
        personajes: chars,
      }
      responseCache.set(cacheKey, result)
      return result
    } catch (e) {
      logger.error(e)
      throw new Error(`Kitsu manga detail fail: ${e}`)
    }
  }
}
