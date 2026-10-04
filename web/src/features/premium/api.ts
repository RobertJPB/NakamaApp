import { api } from '../../lib/axios'

export const premiumApi = {
  checkout: async (planId: string) => {
    const res = await api.post('/api/pagos/checkout', { planId })
    return res.data
  }
}
