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
    mangas: (Partial<import('../../../domain/entities/Anime').Anime> & {
      sinopsisTraducida?: boolean
    })[]
  }> {
    const cacheKey = `kitsu_search_manga_${busqueda}_${pagina}_${perPage}`
    const cached = (await responseCache.get(cacheKey)) as
      | {
          pageInfo?: { total: number; currentPage: number; lastPage: number }
          mangas: (Partial<import('../../../domain/entities/Anime').Anime> & {
            sinopsisTraducida?: boolean
          })[]
        }
      | undefined
    if (cached) return cached

    const offset = (pagina - 1) * perPage
    let url = `${KITSU_URL}/manga?page[limit]=${perPage}&page[offset]=${offset}`
    if (busqueda) {
      url += `&filter[text]=${encodeURIComponent(busqueda)}`
    }

    try {
      const res = await fetch(url, { headers: { Accept: 'application/vnd.api+json' } })
      if (!res.ok) throw new Error('Error al buscar manga en Kitsu')

      const data = (await res.json()) as {
        data: import('../../../application/types/KitsuTypes').KitsuResource[]
        meta?: { count?: number }
        included?: import('../../../application/types/KitsuTypes').KitsuResource[]
      }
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
    anime: Partial<import('../../../domain/entities/Anime').Anime> & { sinopsisTraducida?: boolean }
    generos?: string[]
    personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
  }> {
    const cacheKey = `kitsu_detail_manga_${externalId}`
    const cached = (await responseCache.get(cacheKey)) as
      | {
          anime: Partial<import('../../../domain/entities/Anime').Anime> & {
            sinopsisTraducida?: boolean
          }
          generos?: string[]
          personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
        }
      | undefined
    if (cached) {
      if (cached.anime && !cached.anime.sinopsisTraducida && cached.anime.sinopsis) {
        translateText(cached.anime.sinopsis).then((t) => {
          if (t) {
            cached.anime.sinopsis = t
            cached.anime.sinopsisTraducida = true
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

      const data = (await res.json()) as {
        data: import('../../../application/types/KitsuTypes').KitsuResource
        included?: import('../../../application/types/KitsuTypes').KitsuResource[]
      }
      const manga = mapKitsuToManga(data.data)

      const includes = data.included || []
      const categorias: string[] = includes
        .filter(
          (inc: import('../../../application/types/KitsuTypes').KitsuResource) =>
            inc.type === 'categories'
        )
        .map(
          (c: import('../../../application/types/KitsuTypes').KitsuResource) => c.attributes.title
        )
        .filter((t): t is string => typeof t === 'string')

      const chars = includes
        .filter(
          (inc: import('../../../application/types/KitsuTypes').KitsuResource) =>
            inc.type === 'characters'
        )
        .map(
          (
            c: import('../../../application/types/KitsuTypes').KitsuResource
          ): import('../../../application/types/KitsuTypes').PersonajeAnimeType => ({
            externalId: c.id,
            nombre: c.attributes?.canonicalName || c.attributes?.name || 'Desconocido',
            imagenUrl: c.attributes?.image?.original || undefined,
            rol: undefined,
          })
        )
        .filter(
          (c: import('../../../application/types/KitsuTypes').PersonajeAnimeType) =>
            c.nombre && c.imagenUrl
        )

      if (manga.sinopsis) {
        translateText(manga.sinopsis as string).then(async (t) => {
          if (t) {
            manga.sinopsis = t
            ;(
              manga as Partial<import('../../../domain/entities/Anime').Anime> & {
                sinopsisTraducida?: boolean
              }
            ).sinopsisTraducida = true
            const cachedNow = (await responseCache.get(cacheKey)) as
              | {
                  anime: Partial<import('../../../domain/entities/Anime').Anime> & {
                    sinopsisTraducida?: boolean
                  }
                  generos?: string[]
                  personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
                }
              | undefined
            if (cachedNow) {
              cachedNow.anime.sinopsis = t
              cachedNow.anime.sinopsisTraducida = true
              responseCache.set(cacheKey, cachedNow)
            }
          }
        })
      }

      const result = {
        anime: manga,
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
