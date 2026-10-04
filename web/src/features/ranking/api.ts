import { api } from '../../lib/axios'

export const rankingApi = {
  getRanking: async (endpoint: string, limit = 100) => {
    const { data } = await api.get(endpoint, { params: { limit } })
    return data
  }
}
