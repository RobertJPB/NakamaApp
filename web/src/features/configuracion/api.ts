import { api } from '../../lib/axios'

export const configuracionApi = {
  getMe: () => api.get('/api/usuarios/me'),
  actualizarMe: (payload: unknown) => api.put('/api/usuarios/me', payload),
  eliminarCuenta: () => api.delete('/api/usuarios/me'),
  getBloqueados: () => api.get('/api/usuarios/bloqueados'),
  desbloquear: (id: string) => api.delete(`/api/usuarios/${id}/bloquear`)
}
