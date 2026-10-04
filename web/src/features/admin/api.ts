import { api } from '../../lib/axios'

export const adminApi = {
  getReportes: (estado: string) => api.get(`/api/reportes?estado=${estado}`),
  resolverReporte: (id: string, estado: string, notasAdmin: unknown) =>
    api.put(`/api/reportes/${id}/resolver`, { estado, notasAdmin }),

  getMerch: (anime?: string) => api.get('/api/admin/merchandising', { params: { anime: anime || undefined } }),
  crearMerch: (item: unknown) => api.post('/api/admin/merchandising', item),
  actualizarMerch: (id: string | undefined, item: unknown) => api.put(`/api/admin/merchandising/${id}`, item),
  eliminarMerch: (id: string | undefined) => api.delete(`/api/admin/merchandising/${id}`)
}
