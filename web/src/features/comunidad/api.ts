import { api } from '../../lib/axios'

export const comunidadApi = {
  // ── CRUD comunidad ─────────────────────────────────────
  crear: (payload: unknown) => api.post('/api/comunidades', payload),
  actualizar: (id: string | undefined, payload: unknown) => api.put(`/api/comunidades/${id}`, payload),
  eliminar: (id: string | undefined) => api.delete(`/api/comunidades/${id}`),
  // ── Listados / detalle ─────────────────────────────────
  listar: (params: string) => api.get(`/api/comunidades${params}`),
  getDetalle: (id: string) => api.get(`/api/comunidades/${id}`),
  getPublicaciones: (id: string, query: string) => api.get(`/api/comunidades/${id}/publicaciones${query}`),
  getMiembros: (id: string) => api.get(`/api/comunidades/${id}/miembros`),
  getEstadoMembresia: (id: string) => api.get(`/api/comunidades/${id}/estado-membresia`),
  getSolicitudes: (id: string) => api.get(`/api/comunidades/${id}/solicitudes`),
  // ── Acciones ───────────────────────────────────────────
  publicar: (id: string, payload: unknown) => api.post(`/api/comunidades/${id}/publicar`, payload),
  votarEncuesta: (payload: unknown) => api.post(`/api/comunidades/votar-encuesta`, payload),
  unirse: (id: string, payload: unknown) => api.post(`/api/comunidades/${id}/unirse`, payload),
  responderSolicitud: (id: string, payload: unknown) => api.post(`/api/comunidades/${id}/solicitudes/responder`, payload),
  salir: (id: string) => api.post(`/api/comunidades/${id}/salir`),
  expulsar: (id: string, usuarioId: string, data: unknown) => api.delete(`/api/comunidades/${id}/miembros/${usuarioId}`, { data }),
  cambiarRol: (id: string, usuarioId: string, payload: unknown) => api.patch(`/api/comunidades/${id}/miembros/${usuarioId}/rol`, payload),
  editarPublicacion: (id: string, payload: unknown) => api.put(`/api/comunidades/publicaciones/${id}`, payload),
  eliminarPublicacionComunidad: (pubId: string) => api.delete(`/api/comunidades/publicaciones/${pubId}`),
  // ── Misc ───────────────────────────────────────────────
  reportar: (payload: unknown) => api.post('/api/reportes', payload),
  eliminarItemFeed: (tipo: string | undefined, id: string | undefined) =>
    api.delete(`/api/feed/${tipo === 'resena' ? 'resena' : 'publicacion'}/${id}`)
}
