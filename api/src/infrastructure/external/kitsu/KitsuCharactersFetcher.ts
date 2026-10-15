import { responseCache } from './KitsuUtils'
import { logger } from '../../../config/logger'
import { KitsuResource, KitsuPaginatedResponse } from '../../../application/types/KitsuTypes'
import { jikanBreaker } from '../../resilience/CircuitBreaker'

export class KitsuCharactersFetcher {
  async buscarPersonajes(
    busqueda: string
  ): Promise<import('../../../application/types/KitsuTypes').PersonajeAnimeType[]> {
    try {
      // Acotar la búsqueda para evitar URLs gigantes y errores 414/400 de Kitsu en móvil
      busqueda = busqueda.slice(0, 80).trim()
      const cacheKey = `personajes_${busqueda.toLowerCase()}`
      const cached = await responseCache.get(cacheKey)
      if (cached !== undefined) {
        return cached as import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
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
          .then((r) => r.json() as Promise<KitsuPaginatedResponse>)
          .catch(() => null)
      )

      // Buscar personajes: query completa + cada palabra individual por separado
      const charQueries = Array.from(new Set([busqueda, ...palabras])).filter((q) => q.length >= 2)

      const charSearches = charQueries.map((q) =>
        fetch(
          `https://kitsu.io/api/edge/characters?filter[name]=${encodeURIComponent(q)}&page[limit]=20&fields[character]=canonicalName,image`
        )
          .then((r) => r.json() as Promise<KitsuPaginatedResponse>)
          .catch(() => null)
      )

      // Lanzar todo en paralelo
      const [animeResults, charResults] = await Promise.all([
        Promise.all(animeSearches),
        Promise.all(charSearches),
      ])

      // Detectar el anime más relevante: priorizamos el que matchea la subquery más larga
      // y que no coincide con el nombre completo de la query (ej: "hinata naruto" → naruto, no hinata)
      let topAnimeId: any = null
      let topAnimeTitles: string = ''
      for (let i = 0; i < subqueries.length; i++) {
        const animeData = animeResults[i]?.data?.[0]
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

      logger.info({ topAnimeId, topAnimeTitles }, 'DEBUG: topAnimeId')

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
      logger.info({ busquedaEsAnime }, 'DEBUG: busquedaEsAnime =')

      // Obtener personajes del anime detectado (principales primero)
      let animeChars: Record<string, any>[] = []
      if (topAnimeId) {
        try {
          const fetchPageAnimeChars = (offset: number): Promise<KitsuPaginatedResponse | null> =>
            fetch(
              `https://kitsu.io/api/edge/anime/${topAnimeId}/anime-characters?include=character&page[limit]=20&page[offset]=${offset}&fields[character]=canonicalName,image&sort=role`
            )
              .then((r) => r.json() as Promise<KitsuPaginatedResponse>)
              .catch(() => null)

          const fetchPageCastings = (offset: number): Promise<KitsuPaginatedResponse | null> =>
            fetch(
              `https://kitsu.io/api/edge/castings?filter[media_id]=${topAnimeId}&filter[media_type]=Anime&filter[is_character]=true&include=character&page[limit]=20&page[offset]=${offset}`
            )
              .then((r) => r.json() as Promise<KitsuPaginatedResponse>)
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
          mediaChars.forEach((mc: KitsuResource) => {
            if (mc.relationships?.character?.data?.id) {
              roles.set(mc.relationships.character.data.id, mc.attributes?.role || 'supporting')
            }
          })

          // Filtrar duplicados de 'includedChars' porque podríamos haber pedido los mismos personajes dos veces
          const uniqueCharsMap = new Map<string, KitsuResource>()
          includedChars.forEach((inc: KitsuResource) => {
            if (
              inc.type === 'characters' &&
              inc.attributes?.image &&
              !uniqueCharsMap.has(inc?.id)
            ) {
              uniqueCharsMap.set(inc?.id, inc)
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
            .filter((c: KitsuResource) => {
              // Si la búsqueda es el nombre del anime (sin palabras extra de personaje),
              // mostrar TODOS los personajes del anime sin filtrar por nombre
              if (busquedaEsAnime) return true
              if (palabras.length <= 1) return true // query corta: mostrar todos
              const nombre = (c.attributes?.canonicalName || '').toLowerCase()
              // Incluir si el nombre del personaje contiene al menos UNA de las palabras
              return palabrasPersonaje.some((p) => {
                if (nombre.includes(p.toLowerCase())) return true
                // Fuzzy simple: comparar sin vocales largas/cortas (o↔ou, u↔uu)
                const fuzzNombre = nombre.replace(/ou/g, 'o').replace(/uu/g, 'u')
                const fuzzP = p.toLowerCase().replace(/ou/g, 'o').replace(/uu/g, 'u')
                return fuzzNombre.includes(fuzzP)
              })
            })
            .map((c: KitsuResource) => {
              let name = c.attributes?.canonicalName || c.attributes?.name || 'Desconocido'
              if (name && name.includes(',')) {
                name = name
                  .split(',')
                  .map((s: string) => s.trim())
                  .reverse()
                  .join(' ')
              }
              return {
                id: c?.id,
                attributes: {
                  canonicalName: name,
                  image: c.attributes?.image,
                },
                role: roles.get(c?.id) || 'supporting',
              }
            })
            .sort((a, b) => {
              if (a.role === 'main' && b.role !== 'main') return -1
              if (a.role !== 'main' && b.role === 'main') return 1
              return 0
            })

          // Si animeChars está vacío, intentamos buscar en Shikimori (Jikan está limitado) usando el ID de MAL.
          if (animeChars.length === 0) {
            try {
              // Obtener mapping a MAL desde Kitsu
              const mappingRes = await fetch(
                `https://kitsu.io/api/edge/anime/${topAnimeId}/mappings`
              )
              if (mappingRes.ok) {
                const mappingData = (await mappingRes.json()) as KitsuPaginatedResponse
                const malMapping = (mappingData.data || []).find(
                  (m: KitsuResource) => m.attributes?.externalSite === 'myanimelist/anime'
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
                          (r: Record<string, any>) =>
                            ((r.roles as string[])?.includes('Main') ||
                              (r.roles as string[])?.includes('Supporting')) &&
                            (
                              r.character as {
                                id: number
                                name?: string
                                image?: { original?: string }
                              }
                            )?.image?.original
                        )
                        .slice(0, 300)

                      shikiChars.forEach((r: Record<string, any>) => {
                        const charData = r.character as {
                          id: number
                          name?: string
                          image?: { original?: string }
                        }
                        const rawName: string = charData.name || 'Desconocido'
                        const nombre = rawName.includes(',')
                          ? rawName
                              .split(',')
                              .map((s: string) => s.trim())
                              .reverse()
                              .join(' ')
                          : rawName
                        animeChars.push({
                          id: `char_shiki_${charData.id}`,
                          attributes: {
                            canonicalName: nombre,
                            image: {
                              original:
                                charData.image && charData.image.original
                                  ? `https://shikimori.one${charData.image.original}`
                                  : undefined,
                            },
                          },
                        } as import('../../../application/types/KitsuTypes').KitsuResource)
                      })
                    }
                  }
                }
              }
            } catch (err) {
              logger.error({ err }, 'Shikimori character fallback error in search:')
            }
          }
        } catch (err) {
          logger.error({ err }, 'Error fetching anime characters:')
        }
      }

      // Consolidar todos los resultados de búsqueda de personajes por nombre
      const map = new Map<
        string,
        import('../../../application/types/KitsuTypes').PersonajeAnimeType
      >()
      const nombresVistos = new Set<string>()

      const addChar = (
        c: Partial<import('../../../application/types/KitsuTypes').KitsuResource>
      ) => {
        if (!c?.attributes?.image) return
        let name = c.attributes?.canonicalName || c.attributes?.name || 'Desconocido'
        if (name && name.includes(',')) {
          name = name
            .split(',')
            .map((s: string) => s.trim())
            .reverse()
            .join(' ')
        }

        const lowerName = (name || '').toLowerCase()
        if (nombresVistos.has(lowerName)) return
        nombresVistos.add(lowerName)

        const id = c?.id?.toString() || 'unknown'
        if (!map.has(id)) {
          map.set(id, {
            id,
            nombre: name,
            imagenUrl:
              (c.attributes?.image as { original?: string; large?: string })?.original ||
              (c.attributes?.image as { original?: string; large?: string })?.large ||
              undefined,
          })
        }
      }

      // Priorizar los personajes del anime detectado (principales primero)
      animeChars.forEach(addChar)

      // Completar con todos los resultados de búsquedas de personajes por nombre
      charResults.forEach((r: KitsuPaginatedResponse | null) => {
        ;(r?.data || []).forEach(addChar)
      })

      // Fallback final: Si después de todo Kitsu no arrojó ningún personaje (búsqueda de personaje directa fallida)
      // intentamos buscar directamente en Jikan por nombre.
      if (map.size === 0) {
        try {
          const jikanSearchRes = await jikanBreaker.execute(async () => {
            const r = await fetch(
              `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(busqueda)}&order_by=favorites&sort=desc&limit=20`
            )
            if (!r.ok) throw new Error(`Jikan HTTP ${r.status}`)
            return r
          })
          if (jikanSearchRes.ok) {
            const jikanData = (await jikanSearchRes.json()) as {
              data?: Array<{
                mal_id: number
                name?: string
                images?: { webp?: { image_url: string }; jpg?: { image_url: string } }
              }>
            }
            ;(jikanData.data || []).forEach(
              (entry: NonNullable<NonNullable<(typeof jikanData)['data']>[0]>) => {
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
                  })
                }
              }
            )
          }
        } catch (err) {
          logger.error({ err }, 'General Jikan character search fallback error:')
        }
      }

      const result = Array.from(map.values()).slice(0, 80)
      responseCache.set(cacheKey, result)
      return result
    } catch (e) {
      logger.error({ err: e }, 'Error fetching characters from Kitsu:')
      return []
    }
  }
}
