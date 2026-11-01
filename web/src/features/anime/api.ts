import { api } from '../../lib/axios'

/** Forma mínima de un ítem raw de la API de Kitsu */
export interface KitsuAnimeRaw {
  id: string
  attributes: {
    status?: string
    startDate?: string
    canonicalTitle?: string
    titles?: { en_jp?: string; en?: string; ja_jp?: string; [key: string]: string | undefined }
    posterImage?: { small?: string; medium?: string; original?: string; large?: string; tiny?: string }
    episodeCount?: number
    userCount?: number
    showType?: string
    [key: string]: unknown
  }
}

export const animeApi = {
  getAnime: (id: string | number) => api.get(`/api/animes/${id}`),
  buscar: (busqueda: string) => api.get(`/api/animes?busqueda=${encodeURIComponent(busqueda)}`),
  populares: (query = '') => api.get(`/api/animes/populares${query}`),
  getMangaDetalle: (externalId: string) => api.get(`/api/mangas/detalle/${externalId}`),
  prefetch: (externalId: string) => api.get(`/api/animes/${externalId}`).catch(() => {}),
  recomendaciones: (usuarioId: string) => api.get(`/api/recomendaciones/usuario/${usuarioId}`),
  ranking: (limit = 10) => api.get('/api/ranking', { params: { limit } }),
  resenasRecientes: () => api.get('/api/resenas/recientes'),
  jikanSchedule: (day: string) => api.get(`/api/animes/jikan/schedules/${day}`),
  crearResena: (payload: unknown) => api.post('/api/resenas', payload),
  actualizarResena: (id: string | undefined, payload: unknown) => api.put(`/api/resenas/${id}`, payload),
  eliminarResena: (id: string) => api.delete(`/api/resenas/${id}`),
  crearResenaPersonaje: (personajeId: string | number, payload: unknown) =>
    api.post(`/resenas/personaje/${personajeId}`, payload),
  publicarEnFeed: (payload: unknown) => api.post('/api/feed', payload),
  getUpcomingVip: async (vipIds: string) => {
    const res = await fetch(`https://kitsu.io/api/edge/anime?filter[id]=${vipIds}&page[limit]=20`)
    return res.json()
  },
  getUpcomingStatus: async () => {
    const res = await fetch('https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=-userCount&page[limit]=20')
    return res.json()
  },
  getUpcomingEstrenos: async () => {
    const urls = [
      'https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=startDate&page[limit]=20',
      'https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=startDate&page[limit]=20&page[offset]=20',
      'https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=-userCount&page[limit]=20',
      'https://kitsu.io/api/edge/anime?filter[status]=upcoming&sort=-userCount&page[limit]=20&page[offset]=20'
    ]

    const settled = await Promise.allSettled(
      urls.map(url =>
        fetch(url, {
          headers: { Accept: 'application/vnd.api+json' }
        }).then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r.json()
        })
      )
    )

    const rawList: KitsuAnimeRaw[] = []
    for (const res of settled) {
      if (res.status === 'fulfilled' && Array.isArray(res.value?.data)) {
        rawList.push(...(res.value.data as KitsuAnimeRaw[]))
      }
    }
    return rawList
  },
}
