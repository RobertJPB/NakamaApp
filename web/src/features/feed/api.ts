import { api } from '../../lib/axios'

export const feedApi = {
  getFeed: async ({ pageParam = 1, type = 'todo' }: { pageParam?: number, type?: string }) => {
    const { data } = await api.get(`/api/feed/${type}?page=${pageParam}&limit=10`)
    return data
  },
  getFeedCursor: async (url: string) => {
    const { data } = await api.get(url)
    return data
  },
  votarEncuesta: async (opcionId: string) => {
    const { data } = await api.post('/api/comunidades/votar-encuesta', { opcionId })
    return data
  },
  editarPublicacion: async (id: string, contenido: string) => {
    const { data } = await api.put(`/api/comunidades/publicaciones/${id}`, { contenido })
    return data
  },
  eliminarItemFeed: async (tipo: string, id: string) => {
    const { data } = await api.delete(`/api/feed/${tipo === 'resena' ? 'resena' : 'publicacion'}/${id}`)
    return data
  },
  toggleLike: async (tipo: string, itemId: string) => {
    const { data } = await api.post(`/api/feed/${tipo}/${itemId}/like`)
    return data
  },
  getComentarios: async (tipo: string, itemId: string, page = 1, limit = 50) => {
    const { data } = await api.get(`/api/feed/${tipo}/${itemId}/comentarios/todos?page=${page}&limit=${limit}`)
    return data.comentarios || []
  },
  comentar: async (tipo: string, itemId: string, contenido: string, padreId?: string) => {
    const payload = padreId ? { contenido, padreId } : { contenido }
    const { data } = await api.post(`/api/feed/${tipo}/${itemId}/comentarios`, payload)
    return data.comentario
  },
  toggleLikeComentario: async (tipo: string, itemId: string, commentId: string): Promise<{ accion: 'liked' | 'unliked', totalLikes: number }> => {
    const { data } = await api.post(`/api/feed/${tipo}/${itemId}/comentarios/${commentId}/like`)
    return data
  },
  eliminarComentario: async (tipo: string, itemId: string, commentId: string) => {
    const { data } = await api.delete(`/api/feed/${tipo}/${itemId}/comentarios/${commentId}`)
    return data
  },
  getSugeridos: async () => {
    const { data } = await api.get('/api/usuarios/sugeridos')
    return data.usuarios || []
  },
  buscarAnime: async (query: string) => {
    const { data } = await api.get(`/api/animes?search=${encodeURIComponent(query)}&limit=5`)
    return data.animes || []
  },
  crearComentario: async (tipo: string, itemId: string, contenido: string, padreId?: string) => {
    const payload = padreId ? { contenido, padreId } : { contenido }
    const { data } = await api.post(`/api/feed/${tipo}/${itemId}/comentarios`, payload)
    return data
  },
  getSugeridosLista: async () => {
    const { data } = await api.get('/api/usuarios/sugeridos')
    return data
  },
  buscarAnimeResena: async (query: string) => {
    const { data } = await api.get(`/api/animes?search=${encodeURIComponent(query)}&limit=5`)
    return data
  },
  publicarResena: async (payload: unknown) => {
    const { data } = await api.post('/api/resenas', payload)
    return data
  },
  crearResena: async (payload: { animeId: string, contenido: string, calificacion?: number, contieneSpoilers?: boolean }) => {
    const { data } = await api.post('/api/resenas', payload)
    return data
  }
}
