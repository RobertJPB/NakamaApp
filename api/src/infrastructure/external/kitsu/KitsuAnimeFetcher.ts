import { KitsuApiClient } from './KitsuApiClient'
import { getMalScoreForKitsuId, translateText, responseCache, KITSU_URL } from './KitsuUtils'
import { mapKitsuToAnime, mapKitsuToManga, limpiarSinopsis } from './KitsuMapper'
import { Anime } from '../../../domain/entities/Anime'
import { logger } from '../../../config/logger'
import { KitsuPaginatedResponse } from '../../../application/types/KitsuTypes'
import { jikanBreaker } from '../../resilience/CircuitBreaker'

const GENRE_MAP: Record<string, string> = {
  Action: 'Acción',
  Adventure: 'Aventura',
  Comedy: 'Comedia',
  Drama: 'Drama',
  Fantasy: 'Fantasía',
  Horror: 'Terror',
  Mystery: 'Misterio',
  Romance: 'Romance',
  'Sci-Fi': 'Ciencia Ficción',
  'Slice of Life': 'Recuentos de la vida',
  Sports: 'Deportes',
  Supernatural: 'Sobrenatural',
  Thriller: 'Suspenso',
  Psychological: 'Psicológico',
  Music: 'Música',
  'Mahou Shoujo': 'Chicas Mágicas',
  Mecha: 'Mecha',
  Ecchi: 'Ecchi',
}

import type { KitsuMangaFetcher } from './KitsuMangaFetcher'

export class KitsuAnimeFetcher {
  private apiClient: KitsuApiClient
  // Dependencia a KitsuMangaFetcher inyectada o instanciada para buscarMangas/detalles
  private mangaFetcher: KitsuMangaFetcher

  constructor(apiClient: KitsuApiClient, mangaFetcher: KitsuMangaFetcher) {
    this.apiClient = apiClient
    this.mangaFetcher = mangaFetcher
  }

  async fetchKitsuPaginated(
    baseEndpoint: string,
    limitRequerido: number,
    offsetInicial: number
  ): Promise<KitsuPaginatedResponse> {
    const promises = []
    let fetched = 0
    let currentOffset = offsetInicial
    const separator = baseEndpoint.includes('?') ? '&' : '?'

    while (fetched < limitRequerido) {
      const take = Math.min(20, limitRequerido - fetched)
      const url = `${baseEndpoint}${separator}page[limit]=${take}&page[offset]=${currentOffset}`
      promises.push(this.apiClient.fetchKitsu(url))
      fetched += take
      currentOffset += take
    }

    const results = await Promise.all(promises)
    const combinedData = results.reduce(
      (acc: any[], curr: any) => acc.concat(curr.data || []),
      [] as any[]
    )
    const combinedIncluded = results.reduce(
      (acc: any[], curr: any) => acc.concat(curr.included || []),
      [] as any[]
    )
    const count = results[0]?.meta?.count || 0

    return { data: combinedData as any[], included: combinedIncluded as any[], meta: { count } }
  }

  async buscarAnimes(
    busqueda: string,
    pagina = 1,
    perPage = 20
  ): Promise<{
    pageInfo?: { total: number; currentPage: number; lastPage: number }
    animes: Partial<import('../../../domain/entities/Anime').Anime>[]
  }> {
    const limit = perPage
    const offset = (pagina - 1) * limit
    busqueda = busqueda.slice(0, 60)
    const query = encodeURIComponent(busqueda)

    const cacheKey = `search_unified_${query}_${pagina}_${perPage}`
    const cached = await responseCache.get(cacheKey)
    if (cached !== undefined)
      return cached as {
        pageInfo?: { total: number; currentPage: number; lastPage: number }
        animes: Partial<import('../../../domain/entities/Anime').Anime>[]
      }

    const [dataAnime, dataManga] = await Promise.all([
      this.fetchKitsuPaginated(`/anime?filter[text]=${query}`, limit, offset).catch(() => ({
        data: [],
        meta: { count: 0 },
      })),
      this.fetchKitsuPaginated(`/manga?filter[text]=${query}`, limit, offset).catch(() => ({
        data: [],
        meta: { count: 0 },
      })),
    ])

    const animes: any[] = (dataAnime.data || []).map(mapKitsuToAnime)
    const mangas = (dataManga.data || []).map(mapKitsuToManga).map(
      (manga: Partial<import('../../../domain/entities/Anime').Anime> & Record<string, any>) =>
        ({
          ...manga,
          externalId: `manga-${manga.externalId}`,
          estadoEmision: manga.estadoPublicacion as string,
          episodios: manga.capitulos as number,
          tipo: (manga as any).tipo ? ((manga as any).tipo as string).toUpperCase() : 'MANGA',
        }) as Partial<Anime>
    )

    const combined = [...animes, ...mangas]
    const q = busqueda.toLowerCase().trim()
    combined.sort((a, b) => {
      const titleA = (a.titulo || '').toLowerCase()
      const titleB = (b.titulo || '').toLowerCase()

      const aStarts = titleA === q || titleA.startsWith(`${q}:`) || titleA.startsWith(`${q} `)
      const bStarts = titleB === q || titleB.startsWith(`${q}:`) || titleB.startsWith(`${q} `)

      if (aStarts && !bStarts) return -1
      if (!aStarts && bStarts) return 1
      return 0
    })

    const finalResults = combined.slice(0, limit)
    const maxCount = (dataAnime.meta?.count || 0) + (dataManga.meta?.count || 0)

    const result = {
      pageInfo: {
        total: maxCount,
        currentPage: pagina,
        lastPage: Math.ceil(maxCount / limit),
      },
      animes: finalResults,
    }

    responseCache.set(cacheKey, result)
    return result
  }

  async obtenerDetalle(externalId: string): Promise<{
    anime: Partial<import('../../../domain/entities/Anime').Anime>
    generos?: string[]
    personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
  }> {
    if (externalId.startsWith('manga-')) {
      const realId = externalId.replace('manga-', '')
      const mangaData = await this.mangaFetcher.obtenerDetalleManga(realId)
      return {
        anime: {
          ...mangaData.anime,
          externalId: `manga-${mangaData.anime.externalId}`,
          estadoEmision: (
            mangaData.anime as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, any>
          ).estadoPublicacion as string,
          episodios: (
            mangaData.anime as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, any>
          ).capitulos as number,
          tipo: (
            mangaData.anime as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, any>
          ).tipo
            ? (
                (
                  mangaData.anime as Partial<import('../../../domain/entities/Anime').Anime> &
                    Record<string, any>
                ).tipo as string
              ).toUpperCase()
            : 'MANGA',
        },
        generos: mangaData.generos || [],
        personajes: mangaData.personajes || [],
      }
    }

    const cacheKey = `detalle_${externalId}`
    const cached = await responseCache.get(cacheKey)
    if (cached !== undefined)
      return cached as {
        anime: Partial<import('../../../domain/entities/Anime').Anime>
        generos?: string[]
        personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
      }

    const data = await this.apiClient.fetchKitsu(
      `/anime/${externalId}?include=categories,characters,characters.character`
    )
    const animeData = data.data
    const included = data.included || []

    const rawCategories = included
      .filter(
        (inc: import('../../../application/types/KitsuTypes').KitsuResource) =>
          inc.type === 'categories'
      )
      .map(
        (cat: import('../../../application/types/KitsuTypes').KitsuResource) =>
          cat.attributes?.title
      )

    let generos: string[] = []
    let anyGenres: string[] = []

    rawCategories.forEach((cat: string) => {
      if (GENRE_MAP[cat]) generos.push(GENRE_MAP[cat])
      else if (cat) anyGenres.push(cat)
    })

    if (anyGenres.length > 0) {
      const joined = anyGenres.join(' | ')
      const translatedStr = await translateText(joined)
      if (translatedStr) {
        const translatedArr = translatedStr.split('|').map((s) => s.trim())
        anyGenres.forEach((cat, index) => {
          generos.push(
            translatedArr[index] ? translatedArr[index].replace(/(^[\s,]+|[\s,]+$)/g, '') : cat
          )
        })
      } else {
        anyGenres.forEach((cat) => generos.push(cat))
      }
    }

    generos = generos.map((g) => g.charAt(0).toUpperCase() + g.slice(1))

    let animeMapping = mapKitsuToAnime(
      animeData as import('../../../application/types/KitsuTypes').KitsuResource
    )

    const [sinopsisTraducida, malScore] = await Promise.all([
      animeMapping.sinopsis ? translateText(animeMapping.sinopsis) : Promise.resolve(null),
      getMalScoreForKitsuId(externalId),
    ])

    if (sinopsisTraducida) {
      animeMapping.sinopsis = limpiarSinopsis(sinopsisTraducida)
      Object.assign(animeMapping, { traducido: true })
    } else {
      animeMapping.sinopsis = limpiarSinopsis(animeMapping.sinopsis)
      Object.assign(animeMapping, { traducido: false })
    }
    if (malScore !== null) animeMapping.calificacionPromedio = malScore

    const personajes = included
      .filter(
        (inc: import('../../../application/types/KitsuTypes').KitsuResource) =>
          inc.type === 'characters' || inc.type === 'anime-characters'
      )
      .map((char: import('../../../application/types/KitsuTypes').KitsuResource) => ({
        externalId: char.id,
        nombre:
          char.attributes?.names?.en ||
          char.attributes?.canonicalName ||
          char.attributes?.name ||
          'Desconocido',
        imagenUrl: char.attributes?.image?.original || char.attributes?.image?.large || null,
      }))
      .filter((p: any) => p.imagenUrl)

    personajes.forEach((p: any) => {
      if (p.nombre.includes(',')) {
        p.nombre = p.nombre
          .split(',')
          .map((s: string) => s.trim())
          .reverse()
          .join(' ')
      }
    })

    if (personajes.length < 30) {
      try {
        const mappingRes = await fetch(`${KITSU_URL}/anime/${externalId}/mappings`, {
          headers: { Accept: 'application/vnd.api+json' },
        })
        if (mappingRes.ok) {
          const mappingData = (await mappingRes.json()) as {
            data?: import('../../../application/types/KitsuTypes').KitsuResource[]
          }
          const malMapping = (mappingData.data || []).find(
            (m: import('../../../application/types/KitsuTypes').KitsuResource) =>
              m.attributes?.externalSite === 'myanimelist/anime'
          )
          const malId = malMapping?.attributes?.externalId
          if (malId) {
            let jikanSuccess = false
            try {
              const jikanRes = await jikanBreaker.execute(async () => {
                const r = await fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`)
                if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
                return r
              })
              if (jikanRes.ok) {
                const jikanData = (await jikanRes.json()) as {
                  data?: Array<{
                    character?: {
                      mal_id: number
                      name?: string
                      images?: { jpg?: { image_url: string }; webp?: { image_url: string } }
                    }
                  }>
                }
                const jikanChars = (jikanData.data || [])
                  .filter(
                    (entry: NonNullable<NonNullable<(typeof jikanData)['data']>[0]>) =>
                      entry.character?.images?.webp?.image_url ||
                      entry.character?.images?.jpg?.image_url
                  )
                  .slice(0, 40)

                if (jikanChars.length > personajes.length) {
                  personajes.length = 0
                  jikanChars.forEach(
                    (entry: NonNullable<NonNullable<(typeof jikanData)['data']>[0]>) => {
                      if (!entry.character) return
                      const rawName: string = entry.character.name || 'Desconocido'
                      const nombre = rawName.includes(',')
                        ? rawName
                            .split(',')
                            .map((s: string) => s.trim())
                            .reverse()
                            .join(' ')
                        : rawName
                      personajes.push({
                        externalId: entry.character.mal_id.toString(),
                        nombre,
                        imagenUrl:
                          entry.character.images?.webp?.image_url ||
                          entry.character.images?.jpg?.image_url,
                      })
                    }
                  )
                  jikanSuccess = true
                  logger.info(`[KitsuService] Got ${personajes.length} characters from Jikan`)
                }
              }
            } catch {
              logger.info('[KitsuService] Jikan failed, attempting Shikimori fallback')
            }

            if (!jikanSuccess) {
              logger.info(`[KitsuService] Fetching characters from Shikimori for MAL ID: ${malId}`)
              const shikiRes = await fetch(`https://shikimori.one/api/animes/${malId}/roles`)
              if (shikiRes.ok) {
                const shikiData = await shikiRes.json()
                if (Array.isArray(shikiData)) {
                  const shikiChars = shikiData
                    .filter((r) => r.roles.includes('Main') || r.roles.includes('Supporting'))
                    .slice(0, 40)
                  if (shikiChars.length > personajes.length) {
                    personajes.length = 0
                    shikiChars.forEach(
                      (entry: {
                        character: { id: number; name: string; image?: { original: string } }
                      }) => {
                        if (!entry.character) return
                        const img = entry.character.image?.original
                        personajes.push({
                          externalId: entry.character.id.toString(),
                          nombre: entry.character.name || 'Desconocido',
                          imagenUrl: img ? `https://shikimori.one${img}` : null,
                        })
                      }
                    )
                    logger.info(`[KitsuService] Got ${personajes.length} characters from Shikimori`)
                  }
                }
              }
            }
          }
        }
      } catch (err) {
        logger.error({ err }, 'Jikan character fallback error:')
      }
    }

    if (animeMapping.titulo?.toLowerCase().includes('orb: on the movements')) {
      animeMapping.sinopsis =
        'En la Europa del siglo XV, la herejía es castigada con la quema en la hoguera. Rafal, un niño prodigio, está destinado a especializarse en teología en la universidad, pero su encuentro con un misterioso erudito lo lleva a descubrir una verdad prohibida: que la Tierra se mueve alrededor del Sol.\n\nAtrapado entre su sed de conocimiento y la implacable persecución de la Inquisición, Rafal deberá decidir si vale la pena arriesgar su propia vida por proteger y transmitir esta revolucionaria investigación a las futuras generaciones.'
      const wrapProxy = (url: string) => `/api/animes/proxy-image?url=${encodeURIComponent(url)}`
      personajes.push(
        {
          externalId: '279996',
          nombre: 'Nowak',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279996-MdHZp8RFDafh.png'
          ),
        },
        {
          externalId: '280003',
          nombre: 'Draka',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280003-Fu17utO1VAsD.png'
          ),
        },
        {
          externalId: '280005',
          nombre: 'Schmitt',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280005-7OvMzRzuFVPx.png'
          ),
        },
        {
          externalId: '280002',
          nombre: 'Oczy',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280002-3E9GkKZ8YH9D.png'
          ),
        },
        {
          externalId: '279999',
          nombre: 'Badeni',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279999-VKadGXZplQiE.png'
          ),
        },
        {
          externalId: '280001',
          nombre: 'Rafał',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280001-40iXrV4vLyqR.png'
          ),
        },
        {
          externalId: '279998',
          nombre: 'Jolenta',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279998-Jxzcihblmclf.png'
          ),
        },
        {
          externalId: '279995',
          nombre: 'Kolbe',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279995-4n4fhISlYg9Z.png'
          ),
        }
      )
    }

    const result = { anime: animeMapping as any, generos, personajes }
    if (
      (
        animeMapping as Partial<import('../../../domain/entities/Anime').Anime> & {
          traducido?: boolean
        }
      ).traducido !== false
    )
      responseCache.set(cacheKey, result)

    return result
  }
}
