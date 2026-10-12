import { api } from '../../lib/axios'

export const mangaApi = {
  getDetalle: (externalId: string) => api.get(`/api/mangas/detalle/${externalId}`),
  getMappings: async (externalId: string) => {
    const res = await fetch(`https://kitsu.io/api/edge/anime/${externalId}/mappings`, {
      headers: { Accept: 'application/vnd.api+json' },
    })
    if (!res.ok) throw new Error('Error al obtener mapeos de manga')
    return res.json()
  },
  getRoles: async (malId: string | number) => {
    const res = await fetch(`https://shikimori.one/api/animes/${malId}/roles`)
    if (!res.ok) throw new Error('Error al obtener roles de personajes')
    return res.json()
  },
}
