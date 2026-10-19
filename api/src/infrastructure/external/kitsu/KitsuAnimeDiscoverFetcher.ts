import { mapKitsuToAnime } from './KitsuMapper'
import { responseCache, franquiciaBase } from './KitsuUtils'
import { Anime } from '../../../domain/entities/Anime'
import { KitsuResource } from '../../../application/types/KitsuTypes'
import type { KitsuAnimeFetcher } from './KitsuAnimeFetcher'

const EXCLUIDOS_POR_GENERO: Record<string, string[]> = {
  Comedy: ['attack on titan'],
}

export class KitsuAnimeDiscoverFetcher {
  constructor(private fetcher: KitsuAnimeFetcher) {}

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
    const cached = await responseCache.get(cacheKey)
    if (cached !== undefined)
      return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    let animes: Partial<Anime>[] = []

    const hayFiltros = genre || tipo || demografia || temporada
    if (hayFiltros) {
      const pool: Partial<import('../../../domain/entities/Anime').Anime>[] =
        await this.obtenerPoolPorGenero({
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
      const data = await this.fetcher.fetchKitsuPaginated(url, limit, offset)
      animes = (data.data || []).map(mapKitsuToAnime)
    }

    if (animes && animes.length > 0) responseCache.set(cacheKey, animes)

    return animes
  }

  async obtenerEnEmision(
    pagina = 1,
    perPage = 20
  ): Promise<Partial<import('../../../domain/entities/Anime').Anime>[]> {
    const limit = perPage
    const offset = (pagina - 1) * limit
    const cacheKey = `emision_${pagina}_${perPage}`
    const cached = await responseCache.get(cacheKey)
    if (cached !== undefined)
      return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

    const url = `/anime?filter[status]=current&sort=-userCount`
    const data = await this.fetcher.fetchKitsuPaginated(url, limit, offset)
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
    const cached = await responseCache.get(cacheKey)
    if (cached !== undefined)
      return cached as Partial<import('../../../domain/entities/Anime').Anime>[]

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

    const data = await this.fetcher.fetchKitsuPaginated(url, POOL_SIZE, 0)
    const titleById = new Map<string, string>()
    if (genre) {
      for (const inc of data.included || []) {
        if (inc.type === 'categories' && inc.attributes?.title)
          titleById.set(inc.id, inc.attributes.title)
      }
    }

    const target = genre?.toLowerCase()
    const rankeado = (data.data || [])
      .map((anime: KitsuResource, index: number) => {
        const cats = (anime.relationships?.categories?.data || [])
          .map(
            (rel: import('../../../application/types/KitsuTypes').KitsuResource) =>
              titleById.get(rel.id) || ''
          )
          .filter(Boolean)
        const total = cats.length || 1
        const coincide = cats.some((c: string) => c.toLowerCase() === target)
        return {
          anime: mapKitsuToAnime(anime),
          score: coincide ? 1 / total : 0,
          rank: index,
        }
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
