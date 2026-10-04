import { api } from '../../lib/axios'

export const ruletaApi = {
  populares: (params: Record<string, unknown>) => api.get('/api/animes/populares', { params })
}
