import { api } from '../../lib/axios'

export const tierlistApi = {
  getPlantillas: () => api.get('/api/plantillas'),
  crearPlantilla: (payload: unknown) => api.post('/api/plantillas', payload),
  eliminarPlantilla: (id: string) => api.delete(`/api/plantillas/${id}`),
  buscarAnimes: (val: string) => api.get(`/api/animes?busqueda=${encodeURIComponent(val)}&limit=6`),
  buscarPersonajes: (val: string) => api.get(`/api/animes/personajes?busqueda=${encodeURIComponent(val)}`),
  publicarEnFeed: (payload: unknown) => api.post('/api/feed', payload),
  publicarEnComunidad: (comunidadId: string, payload: unknown) =>
    api.post(`/api/comunidades/${comunidadId}/publicaciones`, payload)
}
