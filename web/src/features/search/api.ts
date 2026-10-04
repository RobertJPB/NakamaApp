import { api } from '../../lib/axios'

export const searchApi = {
  animes: (query: string) => api.get(`/api/animes?busqueda=${query}&limit=20`),
  usuarios: (query: string) => api.get(`/api/usuarios/buscar?q=${query}`),
  resenas: (query: string) => api.get(`/api/resenas/buscar?q=${query}`),
  comunidades: (query: string) => api.get(`/api/comunidades/buscar?q=${query}`),
  colecciones: (query: string) => api.get(`/api/colecciones/buscar?q=${query}`)
}
