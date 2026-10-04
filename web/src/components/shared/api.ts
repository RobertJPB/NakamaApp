import { api } from '../../lib/axios'

export const sharedApi = {
  prefetch: (url: string) => api.get(url),
  reportar: (payload: unknown) => api.post('/api/reportes', payload),
  buscarAnimes: (busqueda: string) => api.get(`/api/animes?busqueda=${encodeURIComponent(busqueda)}&limit=4`),
  buscarUsuarios: (busqueda: string) => api.get(`/api/usuarios/buscar?q=${encodeURIComponent(busqueda)}`)
}
