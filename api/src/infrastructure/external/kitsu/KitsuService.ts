import { IAnimeExternalService } from '../../../application/interfaces/IAnimeExternalService'
import { mapKitsuToAnime, mapKitsuToManga, limpiarSinopsis } from './KitsuMapper'
import { Anime } from '../../../domain/entities/Anime'
import { crearCacheConRespaldoRedis } from '../../services/RedisCache'

const KITSU_URL = 'https://kitsu.io/api/edge'

// Cache para notas MAL: kitsuId -> score
const MAL_CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 horas
const malScoreCache = crearCacheConRespaldoRedis<string, { score: number }>(1000, MAL_CACHE_TTL_MS)

// Cache general para respuestas de API (búsquedas y populares)
const RESPONSE_CACHE_TTL = 60 * 60 * 1000 // 1 hora
const responseCache = crearCacheConRespaldoRedis<string, any>(500, RESPONSE_CACHE_TTL)

async function getMalScoreForKitsuId(kitsuId: string): Promise<number | null> {
  // Check cache first
  const cached = malScoreCache.get(kitsuId)
  if (cached !== undefined) {
    return cached.score
  }

  try {
    // Obtener el MAL ID desde el mapping de Kitsu
    const mappingRes = await fetch(
      `${KITSU_URL}/mappings?filter[externalSite]=myanimelist/anime&filter[item_id]=${kitsuId}&filter[item_type]=Anime`,
      { headers: { Accept: 'application/vnd.api+json' } }
    )
    if (!mappingRes.ok) return null
    const mappingData = (await mappingRes.json()) as any
    const malId = mappingData.data?.[0]?.attributes?.externalId
    if (!malId) return null

    // Consultar Jikan (API pública de MAL) para obtener la nota
    const jikanRes = await fetch(`https://api.jikan.moe/v4/anime/${malId}`)
    if (!jikanRes.ok) return null
    const jikanData = (await jikanRes.json()) as any
    const score = jikanData.data?.score
    if (!score) return null

    const rounded = parseFloat(score.toFixed(2))
    malScoreCache.set(kitsuId, { score: rounded })
    return rounded
  } catch {
    // Si falla, simplemente no actualizamos la nota
    return null
  }
}

export async function translateText(text: string): Promise<string | null> {
  if (!text) return null

  const esErrorTraduccion = (t: string) => /QUERY LENGTH/i.test(t) || /MAX ALLOWED QUERY/i.test(t)

  // El resultado limpio debe verse como texto, no como mensaje de error de la API de traducción
  const validar = (t: string | undefined): t is string =>
    !!t && !esErrorTraduccion(t) && !t.startsWith('QUERY')

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
  }

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t`,
      {
        method: 'POST',
        headers,
        body: 'q=' + encodeURIComponent(text),
      }
    )

    if (res.ok) {
      const data = (await res.json()) as any
      const raw: string = data[0].map((item: any) => item[0]).join('')
      const clean = raw
        .replace(/\r\n/g, '\n')
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        .trim()
      if (validar(clean)) return clean
    }
  } catch (err) {
    console.error('Translation error (POST gtx):', err)
  }

  // Fallback a clients5 (solo GET soportado usualmente)
  try {
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=es&q=${encodeURIComponent(text.substring(0, 1500))}`,
      { headers: { 'User-Agent': headers['User-Agent'] } }
    )
    if (res.ok) {
      const data = (await res.json()) as any
      const clean = data[0][0]
        .replace(/\r\n/g, '\n')
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        .trim()
      if (validar(clean)) return clean
    }
  } catch (err) {
    console.error('Translation error (clients5):', err)
  }

  // Fallback a MyMemory con chunking para evitar QUERY LENGTH LIMIT EXCEEDED.
  // `[\s\S]` (no solo `.`) para que los saltos de línea no rompan el chunking.
  try {
    const chunks = text.match(/[\s\S]{1,450}(?:\s|$)/g) || [text]
    let translated = ''
    let success = true
    for (const chunk of chunks) {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=en|es&de=support@nakama.com`
      )
      if (!res.ok) {
        success = false
        break
      }
      const data = (await res.json()) as any
      const t = data.responseData?.translatedText
      if (validar(t)) {
        translated += t + ' '
      } else {
        success = false
        break
      }
    }
    if (success && translated.trim().length > 0) {
      const clean = translated
        .replace(/\r\n/g, '\n')
        .replace(/([^\n])\n([^\n])/g, '$1 $2')
        .trim()
      if (validar(clean)) return clean
    }
  } catch (err) {
    console.error('Translation error (MyMemory):', err)
  }

  // Fallback 4: LibreTranslate (instancias públicas gratuitas)
  const libreInstances = [
    'https://libretranslate.de',
    'https://translate.terraprint.co',
    'https://lt.vern.cc',
  ]
  for (const instance of libreInstances) {
    try {
      const textTruncated = text.substring(0, 3000)
      const res = await fetch(`${instance}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: textTruncated, source: 'en', target: 'es', format: 'text' }),
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const data = (await res.json()) as any
        const translated = data.translatedText
        if (validar(translated)) {
          console.log(`[translateText] Success via LibreTranslate: ${instance}`)
          return translated
            .replace(/\r\n/g, '\n')
            .replace(/([^\n])\n([^\n])/g, '$1 $2')
            .trim()
        }
      }
    } catch {
      // next instance
    }
  }

  console.error('[translateText] All translation providers failed.')
  return null
}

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
function franquiciaBase(titulo: string): string {
  return (titulo || '')
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s*[:\-]\s.*$/, '') // corta en ":" o " - " ("Attack on Titan: Chronicle" -> "attack on titan")
    .replace(/-/g, ' ') // unifica "One-Punch Man" -> "one punch man"
    .replace(/\b(1st|2nd|3rd|4th|[0-9]+(?:st|nd|rd|th))\s+(season|series|cour|part)\b/g, ' ')
    .replace(/\b(second|third|fourth|fifth)\s+season\b/g, ' ')
    .replace(/\bseason\s+[0-9]+\b/g, ' ')
    .replace(/\bpart\s+[0-9]+\b/g, ' ')
    .replace(/\bchapter\s+[0-9]+\s*$/g, '')
    .replace(/\s+[0-9]+\s*$/g, '')
    .replace(/\s*√\w+\s*$/g, '')
    .replace(/\s*:\s*re(\s*[0-9]+)?\s*$/g, '')
    .replace(/\s+(ii|iii|iv|v|vi|vii|viii)\s*$/g, '')
    .replace(/\s+(specials|ova|movie|film|recap)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Franquicias que Kitsu marca con un género solo por sus especiales/parodias, pero que
// no deberían aparecer en esa categoría. Claves en formato de franquiciaBase().
const EXCLUIDOS_POR_GENERO: Record<string, string[]> = {
  Comedy: ['attack on titan'],
}

export class KitsuService implements IAnimeExternalService {
  private async fetchKitsu(endpoint: string) {
    const url = `${KITSU_URL}${endpoint}`
    const res = await fetch(url, {
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
      },
    })
    if (!res.ok) throw new Error(`Kitsu API error: ${res.status} - ${res.statusText}`)
    return (await res.json()) as any
  }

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
      promises.push(this.fetchKitsu(url))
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
    const data = await this.fetchKitsu(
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
      console.error(e)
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
      // Async translate if missing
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

      // Async translate
      if (manga.sinopsis) {
        translateText(manga.sinopsis).then((t) => {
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
        personajes: chars.slice(0, 50),
      }

      responseCache.set(cacheKey, result)
      return result
    } catch (e) {
      console.error('Error fetching detail from Kitsu (Manga):', e)
      throw e
    }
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
      const data = await this.fetchKitsuPaginated(url, limit, offset)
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
    const data = await this.fetchKitsuPaginated(url, limit, offset)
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

    const data = await this.fetchKitsuPaginated(url, POOL_SIZE, 0)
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
    try {
      // Acotar la búsqueda para evitar URLs gigantes y errores 414/400 de Kitsu en móvil
      busqueda = busqueda.slice(0, 80).trim()
      const cacheKey = `personajes_${busqueda.toLowerCase()}`
      const cached = responseCache.get(cacheKey)
      if (cached !== undefined) {
        return cached
      }

      const palabras = busqueda.split(/\s+/).filter(Boolean)

      // ── Estrategia inteligente ────────────────────────────────────────────────
      // 1. Buscar el anime con la consulta completa y con cada subconjunto de
      //    palabras (para detectar "hinata naruto" → anime: naruto, char: hinata)
      // 2. Buscar personajes con la consulta completa y con palabras individuales
      //    (para tolerar distintas romanizaciones: shoyo ↔ shouyou)
      // 3. Priorizar personajes principales del anime detectado.
      // ─────────────────────────────────────────────────────────────────────────

      // Genera todas las subconsultas: la query completa + cada palabra + pares
      const subqueries = Array.from(
        new Set([
          busqueda,
          ...palabras,
          ...(palabras.length > 1 ? palabras.map((_, i) => palabras.slice(i).join(' ')) : []),
        ])
      ).filter((q) => q.length >= 2)

      // Buscar el anime con cada subconsulta (en paralelo), quedarnos con el primero
      const animeSearches = subqueries.map((q) =>
        fetch(
          `https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(q)}&page[limit]=1&fields[anime]=id,titles`
        )
          .then((r) => r.json())
          .catch(() => null)
      )

      // Buscar personajes: query completa + cada palabra individual por separado
      const charQueries = Array.from(new Set([busqueda, ...palabras])).filter((q) => q.length >= 2)

      const charSearches = charQueries.map((q) =>
        fetch(
          `https://kitsu.io/api/edge/characters?filter[name]=${encodeURIComponent(q)}&page[limit]=20&fields[character]=canonicalName,image`
        )
          .then((r) => r.json())
          .catch(() => null)
      )

      // Lanzar todo en paralelo
      const [animeResults, charResults] = await Promise.all([
        Promise.all(animeSearches),
        Promise.all(charSearches),
      ])

      // Detectar el anime más relevante: priorizamos el que matchea la subquery más larga
      // y que no coincide con el nombre completo de la query (ej: "hinata naruto" → naruto, no hinata)
      let topAnimeId: string | null = null
      let topAnimeTitles: string = ''
      for (let i = 0; i < subqueries.length; i++) {
        const animeData = (animeResults[i] as any)?.data?.[0]
        if (!animeData) continue
        const sq = subqueries[i].toLowerCase()
        // Si la subconsulta no es toda la busqueda original y tiene al menos 3 letras, úsala
        // Esto filtra que "shoyo hinata" no use el anime "Shoyo" y en cambio detecte "hinata"
        if (animeData && sq.length >= 3) {
          topAnimeId = animeData.id
          topAnimeTitles = Object.values(animeData.attributes?.titles || {})
            .join(' ')
            .toLowerCase()
          // Si la subconsulta es una sola palabra y hay más palabras, ese es probablemente el anime
          // (ej: "hinata naruto" — "naruto" detecta el anime Naruto)
          if (palabras.length > 1 && palabras.includes(sq)) {
            break // encontramos el anime por una palabra concreta, es suficiente
          }
        }
      }

      console.log('DEBUG: topAnimeId =', topAnimeId, 'topAnimeTitles =', topAnimeTitles)

      // Detectar si la query completa es solo el nombre del anime (sin palabras de personaje)
      // Ej: "mob psycho" → todas las palabras están en el título del anime → mostrar todos los personajes
      const busquedaEsAnime =
        topAnimeId !== null &&
        palabras.every(
          (p) =>
            topAnimeTitles.includes(p.toLowerCase()) ||
            busqueda
              .toLowerCase()
              .split(' ')
              .every((w) => topAnimeTitles.includes(w))
        )
      console.log('DEBUG: busquedaEsAnime =', busquedaEsAnime)

      // Obtener personajes del anime detectado (principales primero)
      let animeChars: any[] = []
      if (topAnimeId) {
        try {
          const fetchPageAnimeChars = (offset: number): Promise<any> =>
            fetch(
              `https://kitsu.io/api/edge/anime/${topAnimeId}/anime-characters?include=character&page[limit]=20&page[offset]=${offset}&fields[character]=canonicalName,image&sort=role`
            )
              .then((r) => r.json())
              .catch(() => null)

          const fetchPageCastings = (offset: number): Promise<any> =>
            fetch(
              `https://kitsu.io/api/edge/castings?filter[media_id]=${topAnimeId}&filter[media_type]=Anime&filter[is_character]=true&include=character&page[limit]=20&page[offset]=${offset}`
            )
              .then((r) => r.json())
              .catch(() => null)

          // Kitsu a veces usa 'anime-characters' y a veces 'castings' para los personajes. Pedimos ambos.
          const pages = await Promise.all([
            fetchPageAnimeChars(0),
            fetchPageAnimeChars(20),
            fetchPageAnimeChars(40),
            fetchPageAnimeChars(60),
            fetchPageCastings(0),
            fetchPageCastings(20),
            fetchPageCastings(40),
            fetchPageCastings(60),
          ])

          const mediaChars = pages.flatMap((p) => p?.data || [])
          const includedChars = pages.flatMap((p) => p?.included || [])

          const roles = new Map<string, string>()
          mediaChars.forEach((mc: any) => {
            if (mc.relationships?.character?.data?.id) {
              roles.set(mc.relationships.character.data.id, mc.attributes?.role || 'supporting')
            }
          })

          // Filtrar duplicados de 'includedChars' porque podríamos haber pedido los mismos personajes dos veces
          const uniqueCharsMap = new Map<string, any>()
          includedChars.forEach((inc: any) => {
            if (inc.type === 'characters' && inc.attributes?.image && !uniqueCharsMap.has(inc.id)) {
              uniqueCharsMap.set(inc.id, inc)
            }
          })
          const chars = Array.from(uniqueCharsMap.values())

          // Si la búsqueda tiene varias palabras y detectamos un anime,
          // filtramos los personajes del anime por las palabras que NO son el anime
          const palabrasPersonaje = topAnimeId
            ? palabras.filter((p) => {
                // Excluir palabras que corresponden al nombre del anime detectado
                // (comparación simple: si el anime JSON las contiene)
                return p.length >= 2
              })
            : palabras

          animeChars = chars
            .filter((c: any) => {
              // Si la búsqueda es el nombre del anime (sin palabras extra de personaje),
              // mostrar TODOS los personajes del anime sin filtrar por nombre
              if (busquedaEsAnime) return true
              if (palabras.length <= 1) return true // query corta: mostrar todos
              const nombre = (c.attributes?.canonicalName || '').toLowerCase()
              // Incluir si el nombre del personaje contiene al menos UNA de las palabras
              return palabrasPersonaje.some((p) => {
                if (nombre.includes(p.toLowerCase())) return true
                // Fuzzy simple: comparar sin vocales largas/cortas (o↔ou, u↔uu)
                const normNombre = nombre
                  .replace(/ou/g, 'o')
                  .replace(/uu/g, 'u')
                  .replace(/aa/g, 'a')
                const normP = p
                  .toLowerCase()
                  .replace(/ou/g, 'o')
                  .replace(/uu/g, 'u')
                  .replace(/aa/g, 'a')
                return normNombre.includes(normP)
              })
            })
            .sort((a: any, b: any) => {
              const roleA = roles.get(a.id) === 'main' ? 0 : 1
              const roleB = roles.get(b.id) === 'main' ? 0 : 1
              return roleA - roleB
            })

          // Si el filtro fue muy restrictivo y no devolvió nada, mostrar todos los del anime
          if (animeChars.length === 0) {
            animeChars = chars.sort((a: any, b: any) => {
              const roleA = roles.get(a.id) === 'main' ? 0 : 1
              const roleB = roles.get(b.id) === 'main' ? 0 : 1
              return roleA - roleB
            })
          }

          console.log('DEBUG: animeChars.length before fallback =', animeChars.length)

          // Fallback a Shikimori cuando Kitsu no tiene suficientes personajes (< 100) para asegurar cantidad
          if (animeChars.length < 200 && topAnimeId) {
            try {
              const mappingRes = await fetch(
                `https://kitsu.io/api/edge/anime/${topAnimeId}/mappings`,
                {
                  headers: { Accept: 'application/vnd.api+json' },
                }
              )
              if (mappingRes.ok) {
                const mappingData = (await mappingRes.json()) as any
                const malMapping = (mappingData.data || []).find(
                  (m: any) => m.attributes?.externalSite === 'myanimelist/anime'
                )
                const malId = malMapping?.attributes?.externalId
                if (malId) {
                  // Fallback a Shikimori (sin problemas de CORS en el backend)
                  const shikiRes = await fetch(`https://shikimori.one/api/animes/${malId}/roles`)
                  if (shikiRes.ok) {
                    const shikiData = await shikiRes.json()
                    if (Array.isArray(shikiData)) {
                      const shikiChars = shikiData
                        .filter(
                          (r: any) =>
                            (r.roles?.includes('Main') || r.roles?.includes('Supporting')) &&
                            r.character?.image?.original
                        )
                        .slice(0, 300)

                      shikiChars.forEach((r: any) => {
                        const rawName: string = r.character.name || 'Desconocido'
                        const nombre = rawName.includes(',')
                          ? rawName
                              .split(',')
                              .map((s: string) => s.trim())
                              .reverse()
                              .join(' ')
                          : rawName
                        animeChars.push({
                          id: `char_shiki_${r.character.id}`,
                          attributes: {
                            canonicalName: nombre,
                            image: {
                              original: `https://shikimori.one${r.character.image.original}`,
                            },
                          },
                        })
                      })
                    }
                  }
                }
              }
            } catch (err) {
              console.error('Shikimori character fallback error in search:', err)
            }
          }
        } catch (err) {
          console.error('Error fetching anime characters:', err)
        }
      }

      // Consolidar todos los resultados de búsqueda de personajes por nombre
      const map = new Map<string, any>()
      const nombresVistos = new Set<string>()

      const addChar = (c: any) => {
        if (!c?.attributes?.image) return
        let name = c.attributes?.canonicalName || c.attributes?.name || 'Desconocido'
        if (name.includes(',')) {
          name = name
            .split(',')
            .map((s: string) => s.trim())
            .reverse()
            .join(' ')
        }

        const lowerName = name.toLowerCase()
        if (nombresVistos.has(lowerName)) return
        nombresVistos.add(lowerName)

        const id = c.id.toString()
        if (!map.has(id)) {
          map.set(id, {
            id,
            nombre: name,
            imagenUrl: c.attributes.image.original || c.attributes.image.large || null,
            animeTitulo: null,
          })
        }
      }

      // Priorizar los personajes del anime detectado (principales primero)
      animeChars.forEach(addChar)

      // Completar con todos los resultados de búsquedas de personajes por nombre
      charResults.forEach((r: any) => {
        ;(r?.data || []).forEach(addChar)
      })

      // Fallback final: Si después de todo Kitsu no arrojó ningún personaje (búsqueda de personaje directa fallida)
      // intentamos buscar directamente en Jikan por nombre.
      if (map.size === 0) {
        try {
          const jikanSearchRes = await fetch(
            `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(busqueda)}&order_by=favorites&sort=desc&limit=20`
          )
          if (jikanSearchRes.ok) {
            const jikanData = (await jikanSearchRes.json()) as any
            ;(jikanData.data || []).forEach((entry: any) => {
              if (entry.images?.webp?.image_url || entry.images?.jpg?.image_url) {
                const rawName: string = entry.name || 'Desconocido'
                const nombre = rawName.includes(',')
                  ? rawName
                      .split(',')
                      .map((s: string) => s.trim())
                      .reverse()
                      .join(' ')
                  : rawName
                const id = entry.mal_id.toString()
                map.set(id, {
                  id,
                  nombre,
                  imagenUrl: entry.images?.webp?.image_url || entry.images?.jpg?.image_url,
                  animeTitulo: null,
                })
              }
            })
          }
        } catch (err) {
          console.error('General Jikan character search fallback error:', err)
        }
      }

      const result = Array.from(map.values()).slice(0, 80)
      responseCache.set(cacheKey, result)
      return result
    } catch (e) {
      console.error('Error fetching characters from Kitsu:', e)
      return []
    }
  }
}
