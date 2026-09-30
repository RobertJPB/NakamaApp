import { KitsuApiClient } from './KitsuApiClient'
import { getMalScoreForKitsuId, translateText, franquiciaBase, responseCache, KITSU_URL } from './KitsuUtils'
import { IAnimeExternalService } from '../../../application/interfaces/IAnimeExternalService'
import { mapKitsuToAnime, mapKitsuToManga, limpiarSinopsis } from './KitsuMapper'
import { Anime } from '../../../domain/entities/Anime'
import { crearCacheConRespaldoRedis } from '../../services/RedisCache'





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

// Clave de "franquicia" a partir del título, para detectar temporadas/OVAs de un mismo anime
// y no mostrarlas una seguida de otra dentro de una categoría.

// Franquicias que Kitsu marca con un género solo por sus especiales/parodias, pero que
// no deberían aparecer en esa categoría. Claves en formato de franquiciaBase().
const EXCLUIDOS_POR_GENERO: Record<string, string[]> = {
  Comedy: ['attack on titan'],
}

import { KitsuCharactersFetcher } from './KitsuCharactersFetcher'
import { KitsuMangaFetcher } from './KitsuMangaFetcher'

export class KitsuService implements IAnimeExternalService {
  private apiClient = new KitsuApiClient()
  private mangaFetcher = new KitsuMangaFetcher()
  private charactersFetcher = new KitsuCharactersFetcher()
  

  private async fetchKitsuPaginated(
    baseEndpoint: string,
    limitRequerido: number,
    offsetInicial: number
  ) {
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
    const combinedData = results.reduce((acc: any[], curr: any) => acc.concat(curr.data || []), [])
    const combinedIncluded = results.reduce(
      (acc: any[], curr: any) => acc.concat(curr.included || []),
      []
    )
    const count = results[0]?.meta?.count || 0

    return { data: combinedData, included: combinedIncluded, meta: { count } }
  }

  async buscarAnimes(busqueda: string, pagina = 1, perPage = 20) {
    const limit = perPage
    const offset = (pagina - 1) * limit
    // Acotar la búsqueda para evitar URLs gigantes y errores 414/400 de Kitsu en móvil
    busqueda = busqueda.slice(0, 60)
    const query = encodeURIComponent(busqueda)

    const cacheKey = `search_unified_${query}_${pagina}_${perPage}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    // Buscamos animes y mangas en paralelo
    const [dataAnime, dataManga] = await Promise.all([
      this.apiClient.fetchKitsuPaginated(`/anime?filter[text]=${query}`, limit, offset).catch(() => ({
        data: [],
        meta: { count: 0 },
      })),
      this.apiClient.fetchKitsuPaginated(`/manga?filter[text]=${query}`, limit, offset).catch(() => ({
        data: [],
        meta: { count: 0 },
      })),
    ])

    const animes = (dataAnime.data || []).map(mapKitsuToAnime)
    const mangas = (dataManga.data || []).map(mapKitsuToManga).map((manga: any) => ({
      ...manga,
      externalId: `manga-${manga.externalId}`,
      estadoEmision: manga.estadoPublicacion,
      episodios: manga.capitulos,
      tipo: manga.tipo ? manga.tipo.toUpperCase() : 'MANGA',
    }))

    // Juntamos ambos
    const combined = [...animes, ...mangas]

    // Reordenar localmente para dar prioridad si el título coincide de forma exacta o empieza con la búsqueda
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

    // Cortamos a los 'limit' resultados más relevantes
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

  async obtenerDetalle(externalId: string) {
    if (externalId.startsWith('manga-')) {
      const realId = externalId.replace('manga-', '')
      const mangaData = await this.obtenerDetalleManga(realId)
      return {
        anime: {
          ...mangaData.manga,
          externalId: `manga-${mangaData.manga.externalId}`,
          estadoEmision: mangaData.manga.estadoPublicacion,
          episodios: mangaData.manga.capitulos,
          tipo: mangaData.manga.tipo ? mangaData.manga.tipo.toUpperCase() : 'MANGA',
        },
        generos: mangaData.generos || [],
        personajes: mangaData.personajes || [],
      }
    }

    const cacheKey = `detalle_${externalId}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    // Primero obtenemos la data base del anime con géneros
    const data = await this.apiClient.fetchKitsu(
      `/anime/${externalId}?include=categories,characters,characters.character`
    )
    const animeData = data.data
    const included = data.included || []

    const rawCategories = included
      .filter((inc: any) => inc.type === 'categories')
      .map((cat: any) => cat.attributes?.title)

    let generos: string[] = []
    let unknownGenres: string[] = []

    rawCategories.forEach((cat: string) => {
      if (GENRE_MAP[cat]) {
        generos.push(GENRE_MAP[cat])
      } else if (cat) {
        unknownGenres.push(cat)
      }
    })

    if (unknownGenres.length > 0) {
      const joined = unknownGenres.join(' | ')
      const translatedStr = await translateText(joined)
      if (translatedStr) {
        const translatedArr = translatedStr.split('|').map((s) => s.trim())
        // Reemplazamos los desconocidos por sus traducciones
        unknownGenres.forEach((cat, index) => {
          generos.push(
            translatedArr[index] ? translatedArr[index].replace(/(^[\s,]+|[\s,]+$)/g, '') : cat
          )
        })
      } else {
        unknownGenres.forEach((cat) => generos.push(cat))
      }
    }

    // Capitalizamos la primera letra de cada género para que se vea bien
    generos = generos.map((g) => g.charAt(0).toUpperCase() + g.slice(1))

    let animeMapping = mapKitsuToAnime(animeData)

    // Obtener nota MAL y traducción en paralelo para no añadir latencia extra
    const [sinopsisTraducida, malScore] = await Promise.all([
      animeMapping.sinopsis ? translateText(animeMapping.sinopsis) : Promise.resolve(null),
      getMalScoreForKitsuId(externalId),
    ])

    if (sinopsisTraducida) {
      animeMapping.sinopsis = limpiarSinopsis(sinopsisTraducida)
      ;(animeMapping as any).traducido = true // Flag to know if translation succeeded
    } else {
      animeMapping.sinopsis = limpiarSinopsis(animeMapping.sinopsis)
      ;(animeMapping as any).traducido = false
    }
    // Reemplazar nota de Kitsu por la nota real de MAL si se obtuvo
    if (malScore !== null) animeMapping.calificacionPromedio = malScore

    // Kitsu devuelve los personajes en el array 'included' con type 'characters'
    // El include correcto es 'characters.character' para traer la data del personaje
    const personajes = included
      .filter((inc: any) => inc.type === 'characters' || inc.type === 'anime-characters')
      .map((char: any) => ({
        id: char.id,
        nombre:
          char.attributes?.names?.en ||
          char.attributes?.canonicalName ||
          char.attributes?.name ||
          'Desconocido',
        imagenUrl: char.attributes?.image?.original || char.attributes?.image?.large || null,
      }))
      .filter((p: any) => p.imagenUrl) // Solo los que tienen imagen

    // Normalizar nombres en formato "Apellido, Nombre" → "Nombre Apellido" (sin traducir)
    personajes.forEach((p: any) => {
      if (p.nombre.includes(',')) {
        p.nombre = p.nombre
          .split(',')
          .map((s: string) => s.trim())
          .reverse()
          .join(' ')
      }
    })

    // Fallback a Jikan (API pública de MAL) cuando Kitsu no tiene suficientes personajes
    if (personajes.length < 30) {
      try {
        // Usar el endpoint de relaciones /anime/{id}/mappings (más fiable que filter[item_id])
        const mappingRes = await fetch(`${KITSU_URL}/anime/${externalId}/mappings`, {
          headers: { Accept: 'application/vnd.api+json' },
        })
        if (mappingRes.ok) {
          const mappingData = (await mappingRes.json()) as any
          const malMapping = (mappingData.data || []).find(
            (m: any) => m.attributes?.externalSite === 'myanimelist/anime'
          )
          const malId = malMapping?.attributes?.externalId
          if (malId) {
            let jikanSuccess = false
            try {
              console.log(`[KitsuService] Fetching characters from Jikan for MAL ID: ${malId}`)
              const jikanRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}/characters`)
              if (jikanRes.ok) {
                const jikanData = (await jikanRes.json()) as any
                const jikanChars = (jikanData.data || [])
                  .filter(
                    (entry: any) =>
                      entry.character?.images?.webp?.image_url ||
                      entry.character?.images?.jpg?.image_url
                  )
                  .slice(0, 40) // Aumentado a 40 personajes

                if (jikanChars.length > personajes.length) {
                  personajes.length = 0 // Limpiar los de Kitsu
                  jikanChars.forEach((entry: any) => {
                    const rawName: string = entry.character.name || 'Desconocido'
                    // Jikan devuelve nombres en formato "Apellido, Nombre" → invertir a "Nombre Apellido"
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
                  })
                  jikanSuccess = true
                  console.log(`[KitsuService] Got ${personajes.length} characters from Jikan`)
                }
              }
            } catch {
              console.log('[KitsuService] Jikan failed, attempting Shikimori fallback')
            }

            if (!jikanSuccess) {
              console.log(`[KitsuService] Fetching characters from Shikimori for MAL ID: ${malId}`)
              const shikiRes = await fetch(`https://shikimori.one/api/animes/${malId}/roles`)
              if (shikiRes.ok) {
                const shikiData = await shikiRes.json()
                if (Array.isArray(shikiData)) {
                  const shikiChars = shikiData
                    .filter((r) => r.roles.includes('Main') || r.roles.includes('Supporting'))
                    .slice(0, 40)
                  if (shikiChars.length > personajes.length) {
                    personajes.length = 0
                    shikiChars.forEach((entry: any) => {
                      if (!entry.character) return
                      const img = entry.character.image?.original
                      personajes.push({
                        id: entry.character.id.toString(),
                        nombre: entry.character.name || 'Desconocido',
                        imagenUrl: img ? `https://shikimori.one${img}` : null,
                      })
                    })
                    console.log(`[KitsuService] Got ${personajes.length} characters from Shikimori`)
                  }
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Jikan character fallback error:', err)
      }
    }

    // Parche manual para "Orb: On the Movements of the Earth" ya que Kitsu no tiene personajes aún y su sinopsis es muy corta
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

    const result = {
      anime: animeMapping,
      generos,
      personajes,
    }

    if ((animeMapping as any).traducido !== false) {
      responseCache.set(cacheKey, result)
    }

    return result
  }

  async buscarMangas(busqueda: string, pagina: number = 1, perPage: number = 20) {
    return this.mangaFetcher.buscarMangas(busqueda, pagina, perPage)
  }

  async obtenerDetalleManga(externalId: string) {
    return this.mangaFetcher.obtenerDetalleManga(externalId)
  }

  async obtenerPopulares(
    pagina = 1,
    perPage = 18,
    genre?: string,
    seasonYear?: number,
    tipo?: string,
    demografia?: string,
    temporada?: string
  ) {
    const limit = perPage
    const offset = (pagina - 1) * limit

    const cacheKey = `populares_${pagina}_${perPage}_${genre || 'all'}_${seasonYear || 'all'}_${tipo || 'all'}_${demografia || 'all'}_${temporada || 'all'}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    let animes: Partial<Anime>[] = []

    const hayFiltros = genre || tipo || demografia || temporada
    if (hayFiltros) {
      // Dentro de un filtro, en lugar de ordenar solo por popularidad global (que hace que
      // siempre salgan los mismos animes con muchos géneros, p.ej. Attack on Titan, en todas
      // las categorías), priorizamos los animes donde el género consultado representa la mayor
      // proporción de sus categorías, y separamos temporadas de la misma franquicia.
      const pool = await this.obtenerPoolPorGenero({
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
      const data = await this.apiClient.fetchKitsuPaginated(url, limit, offset)
      animes = (data.data || []).map(mapKitsuToAnime)
    }

    if (pagina === 1 && perPage === 18 && !hayFiltros) {
      responseCache.set(cacheKey, animes)
    }

    return animes
  }

  async obtenerEnEmision(pagina = 1, perPage = 20) {
    const limit = perPage
    const offset = (pagina - 1) * limit
    const cacheKey = `emision_${pagina}_${perPage}`
    const cached = responseCache.get(cacheKey)
    if (cached !== undefined) {
      return cached
    }

    // sort=-userCount for popular airing anime
    const url = `/anime?filter[status]=current&sort=-userCount`
    const data = await this.apiClient.fetchKitsuPaginated(url, limit, offset)
    const animes = (data.data || []).map(mapKitsuToAnime)

    responseCache.set(cacheKey, animes)
    return animes
  }

  // Pool de animes de un filtro reordenados por relevancia del género:
  // a mayor proporción de categorías que coinciden con el género consultado,
  // más arriba queda. Desempata con la popularidad original (userCount).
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
    if (cached !== undefined) {
      return cached
    }

    const POOL_SIZE = 100

    // Kitsu solo permite filtrar por temporada junto a un año; si no hay año usamos el actual.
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

    // Solo incluimos categorías cuando hay género, que es cuando necesitamos medir la relevancia
    let url = `/anime?sort=-userCount&${filtros.join('&')}`
    if (genre) url += `&include=categories`

    const data = await this.apiClient.fetchKitsuPaginated(url, POOL_SIZE, 0)
    const titleById = new Map<string, string>()
    if (genre) {
      for (const inc of data.included || []) {
        if (inc.type === 'categories') titleById.set(inc.id, inc.attributes?.title)
      }
    }

    const target = genre?.toLowerCase()
    const rankeado = (data.data || [])
      .map((anime: any, index: number) => {
        const cats = (anime.relationships?.categories?.data || [])
          .map((rel: any) => titleById.get(rel.id) || '')
          .filter(Boolean)
        const total = cats.length || 1
        const coincide = cats.some((c: string) => c.toLowerCase() === target)
        return { anime: mapKitsuToAnime(anime), score: coincide ? 1 / total : 0, rank: index }
      })
      .sort((a: any, b: any) => b.score - a.score || a.rank - b.rank)

    // Kitsu duplica algunas entradas (reemisiones con el mismo título): nos quedamos con la primera
    const vistos = new Set<string>()
    const sinDuplicados = rankeado.filter((entry: any) => {
      const key = (entry.anime.titulo || '').toLowerCase().trim()
      if (!key || vistos.has(key)) return false
      vistos.add(key)
      return true
    })

    // Solo UNA entrada por franquicia: no mostrar "Assassination Classroom" y su "Second Season"
    // (ni la versión en japonés "Ansatsu Kyoushitsu 2nd Season") en la misma página. Nos quedamos
    // con la de mejor posición (mayor relevancia del género / más popular). También excluimos
    // franquicias que no deberían aparecer en esta categoría (ver EXCLUIDOS_POR_GENERO).
    const basesDe = (e: any) => {
      const arr: string[] = []
      if (e.anime.titulo) arr.push(franquiciaBase(e.anime.titulo))
      if (e.anime.tituloRomaji) arr.push(franquiciaBase(e.anime.tituloRomaji))
      return Array.from(new Set(arr.filter(Boolean)))
    }
    const excluidos = EXCLUIDOS_POR_GENERO[genre || '']
    const resultado: any[] = []
    const franquiciasVistas = new Set<string>()
    for (const entry of sinDuplicados) {
      const bases = basesDe(entry)
      if (excluidos && bases.some((b) => excluidos.includes(b))) continue
      if (bases.some((b) => franquiciasVistas.has(b))) continue
      resultado.push(entry)
      bases.forEach((b) => franquiciasVistas.add(b))
    }

    const animes = resultado.map((entry: any) => entry.anime)

    responseCache.set(cacheKey, animes)
    return animes
  }

  async buscarPersonajes(busqueda: string) {
    return this.charactersFetcher.buscarPersonajes(busqueda)
  }
}
