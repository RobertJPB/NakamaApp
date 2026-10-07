import { KitsuApiClient } from './KitsuApiClient'
import {
  getMalScoreForKitsuId,
  translateText,
  franquiciaBase,
  responseCache,
  KITSU_URL,
} from './KitsuUtils'
import { mapKitsuToAnime, mapKitsuToManga, limpiarSinopsis } from './KitsuMapper'
import { Anime } from '../../../domain/entities/Anime'
import { logger } from '../../../config/logger'
import { KitsuResource, KitsuPaginatedResponse } from './KitsuTypes'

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

const EXCLUIDOS_POR_GENERO: Record<string, string[]> = {
  Comedy: ['attack on titan'],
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
      (acc: KitsuResource[], curr: KitsuPaginatedResponse) => acc.concat(curr.data || []),
      []
    )
    const combinedIncluded = results.reduce(
      (acc: KitsuResource[], curr: KitsuPaginatedResponse) => acc.concat(curr.included || []),
      []
    )
    const count = results[0]?.meta?.count || 0

    return { data: combinedData, included: combinedIncluded, meta: { count } }
  }

  async buscarAnimes(busqueda: string, pagina = 1, perPage = 20): Promise<{ pageInfo?: { total: number; currentPage: number; lastPage: number }; animes: Partial<import('../../../domain/entities/Anime').Anime>[] }> {
    const limit = perPage
    const offset = (pagina - 1) * limit
    busqueda = busqueda.slice(0, 60)
    const query = encodeURIComponent(busqueda)

    const cacheKey = `search_unified_${query}_${pagina}_${perPage}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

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

    const animes = (dataAnime.data || []).map(mapKitsuToAnime)
    const mangas = (dataManga.data || []).map(mapKitsuToManga).map(
      (manga: Partial<import('../../../domain/entities/Anime').Anime> & Record<string, unknown>) =>
        ({
          ...manga,
          externalId: `manga-${manga.externalId}`,
          estadoEmision: manga.estadoPublicacion as string,
          episodios: manga.capitulos as number,
          tipo: manga.tipo ? (manga.tipo as string).toUpperCase() : 'MANGA',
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

  async obtenerDetalle(externalId: string): Promise<{ anime: Partial<import('../../../domain/entities/Anime').Anime>; generos?: string[]; personajes: import('./KitsuTypes').PersonajeAnimeType[] }> {
    if (externalId.startsWith('manga-')) {
      const realId = externalId.replace('manga-', '')
      const mangaData = await this.mangaFetcher.obtenerDetalleManga(realId)
      return {
        anime: {
          ...mangaData.manga,
          externalId: `manga-${mangaData.manga.externalId}`,
          estadoEmision: (
            mangaData.manga as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, unknown>
          ).estadoPublicacion as string,
          episodios: (
            mangaData.manga as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, unknown>
          ).capitulos as number,
          tipo: (
            mangaData.manga as Partial<import('../../../domain/entities/Anime').Anime> &
              Record<string, unknown>
          ).tipo
            ? (
                (
                  mangaData.manga as Partial<import('../../../domain/entities/Anime').Anime> &
                    Record<string, unknown>
                ).tipo as string
              ).toUpperCase()
            : 'MANGA',
        },
        generos: mangaData.generos || [],
        personajes: mangaData.personajes || [],
      }
    }

    const cacheKey = `detalle_${externalId}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    const data = await this.apiClient.fetchKitsu(
      `/anime/${externalId}?include=categories,characters,characters.character`
    )
    const animeData = data.data
    const included = data.included || []

    const rawCategories = included
      .filter((inc: import('./KitsuTypes').KitsuResource) => inc.type === 'categories')
      .map((cat: import('./KitsuTypes').KitsuResource) => cat.attributes?.title)

    let generos: string[] = []
    let unknownGenres: string[] = []

    rawCategories.forEach((cat: string) => {
      if (GENRE_MAP[cat]) generos.push(GENRE_MAP[cat])
      else if (cat) unknownGenres.push(cat)
    })

    if (unknownGenres.length > 0) {
      const joined = unknownGenres.join(' | ')
      const translatedStr = await translateText(joined)
      if (translatedStr) {
        const translatedArr = translatedStr.split('|').map((s) => s.trim())
        unknownGenres.forEach((cat, index) => {
          generos.push(
            translatedArr[index] ? translatedArr[index].replace(/(^[\s,]+|[\s,]+$)/g, '') : cat
          )
        })
      } else {
        unknownGenres.forEach((cat) => generos.push(cat))
      }
    }

    generos = generos.map((g) => g.charAt(0).toUpperCase() + g.slice(1))

    let animeMapping = mapKitsuToAnime(animeData)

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
        (inc: import('./KitsuTypes').KitsuResource) =>
          inc.type === 'characters' || inc.type === 'anime-characters'
      )
      .map((char: import('./KitsuTypes').KitsuResource) => ({
        id: char.id,
        nombre:
          char.attributes?.names?.en ||
          char.attributes?.canonicalName ||
          char.attributes?.name ||
          'Desconocido',
        imagenUrl: char.attributes?.image?.original || char.attributes?.image?.large || null,
      }))
      .filter(
        (p: {
          externalId: string
          nombre: string
          rol: string
          imagenUrl: string | null
          descripcion: string | null
        }) => p.imagenUrl
      )

    personajes.forEach(
      (p: {
        externalId: string
        nombre: string
        rol: string
        imagenUrl: string | null
        descripcion: string | null
      }) => {
        if (p.nombre.includes(',')) {
          p.nombre = p.nombre
            .split(',')
            .map((s: string) => s.trim())
            .reverse()
            .join(' ')
        }
      }
    )

    if (personajes.length < 30) {
      try {
        const mappingRes = await fetch(`${KITSU_URL}/anime/${externalId}/mappings`, {
          headers: { Accept: 'application/vnd.api+json' },
        })
        if (mappingRes.ok) {
          const mappingData = (await mappingRes.json()) as {
            data?: import('./KitsuTypes').KitsuResource[]
          }
          const malMapping = (mappingData.data || []).find(
            (m: import('./KitsuTypes').KitsuResource) =>
              m.attributes?.externalSite === 'myanimelist/anime'
          )
          const malId = malMapping?.attributes?.externalId
          if (malId) {
            let jikanSuccess = false
            try {
              logger.info(`[KitsuService] Fetching characters from Jikan for MAL ID: ${malId}`)
              const jikanRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`)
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
                        id: entry.character.mal_id.toString(),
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
                          id: entry.character.id.toString(),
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
          id: '279996',
          nombre: 'Nowak',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279996-MdHZp8RFDafh.png'
          ),
        },
        {
          id: '280003',
          nombre: 'Draka',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280003-Fu17utO1VAsD.png'
          ),
        },
        {
          id: '280005',
          nombre: 'Schmitt',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280005-7OvMzRzuFVPx.png'
          ),
        },
        {
          id: '280002',
          nombre: 'Oczy',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280002-3E9GkKZ8YH9D.png'
          ),
        },
        {
          id: '279999',
          nombre: 'Badeni',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279999-VKadGXZplQiE.png'
          ),
        },
        {
          id: '280001',
          nombre: 'Rafał',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b280001-40iXrV4vLyqR.png'
          ),
        },
        {
          id: '279998',
          nombre: 'Jolenta',
          imagenUrl: wrapProxy(
            'https://s4.anilist.co/file/anilistcdn/character/large/b279998-Jxzcihblmclf.png'
          ),
        },
        {
          id: '279995',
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

  async obtenerPopulares(
    pagina = 1,
    perPage = 18,
    genre?: string,
    seasonYear?: number,
    tipo?: string,
    demografia?: string,
    temporada?: string
  ): Promise<Partial<import('../../../domain/entities/Anime').Anime>[]> {
    const limit = perPage
    const offset = (pagina - 1) * limit
    const cacheKey = `populares_${pagina}_${perPage}_${genre || 'all'}_${seasonYear || 'all'}_${tipo || 'all'}_${demografia || 'all'}_${temporada || 'all'}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    let animes: Partial<Anime>[] = []

    const hayFiltros = genre || tipo || demografia || temporada
    if (hayFiltros) {
      const pool: Partial<import('../../../domain/entities/Anime').Anime>[] = await this.obtenerPoolPorGenero({
        genre,
        seasonYear,
        tipo,
        demografia,
        temporada,
      })
      animes = pool.slice(offset, offset + limit)
    } else {
      let url = `/anime?sort=-userCount`
      if (seasonYear) url += `&filter[seasonYear]=${seasonYear}`
      const data = await this.fetchKitsuPaginated(url, limit, offset)
      animes = (data.data || []).map(mapKitsuToAnime)
    }

    if (pagina === 1 && perPage === 18 && !hayFiltros) responseCache.set(cacheKey, animes)

    return animes
  }

  async obtenerEnEmision(pagina = 1, perPage = 20): Promise<Partial<import('../../../domain/entities/Anime').Anime>[]> {
    const limit = perPage
    const offset = (pagina - 1) * limit
    const cacheKey = `emision_${pagina}_${perPage}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    const url = `/anime?filter[status]=current&sort=-userCount`
    const data = await this.fetchKitsuPaginated(url, limit, offset)
    const animes = (data.data || []).map(mapKitsuToAnime)

    responseCache.set(cacheKey, animes)
    return animes
  }

  private async obtenerPoolPorGenero(params: {
    genre?: string
    seasonYear?: number
    tipo?: string
    demografia?: string
    temporada?: string
  }) {
    const { genre, seasonYear, tipo, demografia, temporada } = params
    const cacheKey = `pool_${genre || 'all'}_${seasonYear || 'all'}_${tipo || 'all'}_${demografia || 'all'}_${temporada || 'all'}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    const POOL_SIZE = 100
    const anioSeason = seasonYear ?? new Date().getFullYear()

    const filtros: string[] = []
    if (genre) filtros.push(`filter[categories]=${encodeURIComponent(genre)}`)
    if (demografia) filtros.push(`filter[categories]=${encodeURIComponent(demografia)}`)
    if (tipo) filtros.push(`filter[subtype]=${encodeURIComponent(tipo)}`)
    if (temporada) {
      filtros.push(`filter[season]=${temporada.toLowerCase()}`)
      filtros.push(`filter[seasonYear]=${anioSeason}`)
    } else if (seasonYear) {
      filtros.push(`filter[seasonYear]=${seasonYear}`)
    }

    let url = `/anime?sort=-userCount&${filtros.join('&')}`
    if (genre) url += `&include=categories`

    const data = await this.fetchKitsuPaginated(url, POOL_SIZE, 0)
    const titleById = new Map<string, string>()
    if (genre) {
      for (const inc of data.included || []) {
        if (inc.type === 'categories') titleById.set(inc.id, inc.attributes?.title)
      }
    }

    const target = genre?.toLowerCase()
    const rankeado = (data.data || [])
      .map((anime: KitsuResource, index: number) => {
        const cats = (anime.relationships?.categories?.data || [])
          .map((rel: import('./KitsuTypes').KitsuResource) => titleById.get(rel.id) || '')
          .filter(Boolean)
        const total = cats.length || 1
        const coincide = cats.some((c: string) => c.toLowerCase() === target)
        return { anime: mapKitsuToAnime(anime as any), score: coincide ? 1 / total : 0, rank: index }
      })
      .sort(
        (a: { score: number; rank: number }, b: { score: number; rank: number }) =>
          b.score - a.score || a.rank - b.rank
      )

    const vistos = new Set<string>()
    const sinDuplicados = rankeado.filter((entry: { anime: Partial<Anime> }) => {
      const key = (entry.anime.titulo || '').toLowerCase().trim()
      if (!key || vistos.has(key)) return false
      vistos.add(key)
      return true
    })

    const basesDe = (e: { anime: Partial<Anime> }) => {
      const arr: string[] = []
      if (e.anime.titulo) arr.push(franquiciaBase(e.anime.titulo))
      if (e.anime.tituloRomaji) arr.push(franquiciaBase(e.anime.tituloRomaji))
      return Array.from(new Set(arr.filter(Boolean)))
    }
    const excluidos = EXCLUIDOS_POR_GENERO[genre || '']
    const resultado: {
      anime: Partial<import('../../../domain/entities/Anime').Anime>
      score: number
      rank: number
    }[] = []
    const franquiciasVistas = new Set<string>()
    for (const entry of sinDuplicados) {
      const bases = basesDe(entry)
      if (excluidos && bases.some((b) => excluidos.includes(b))) continue
      if (bases.some((b) => franquiciasVistas.has(b))) continue
      resultado.push(entry)
      bases.forEach((b) => franquiciasVistas.add(b))
    }

    const animes = resultado.map((entry) => entry.anime)
    responseCache.set(cacheKey, animes)
    return animes
  }
}
