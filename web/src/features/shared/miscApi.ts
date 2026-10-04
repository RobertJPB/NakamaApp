import { api } from '../../lib/axios'

export const coleccionesApi = {
  getEditoriales: () => api.get('/api/colecciones/editoriales'),
  getDetalle: (id: string) => api.get(`/api/colecciones/${id}`),
  getUsuario: (usuarioId: string) => api.get(`/api/colecciones/usuario/${usuarioId}`),
  crear: (payload: unknown) => api.post('/api/colecciones', payload)
}

export const noticiasApi = {
  getNoticias: (endpoint: string) => api.get(endpoint)
}

export const notificacionesApi = {
  getTodas: () => api.get('/api/notificaciones'),
  leer: (id: string) => api.put(`/api/notificaciones/${id}/leer`),
  leerTodo: () => api.put('/api/notificaciones/leer-todo')
}

export const recordatoriosApi = {
  getMisRecordatorios: () => api.get('/api/recordatorios/mis-recordatorios'),
  toggle: (payload: unknown) => api.post('/api/recordatorios/toggle', payload)
}
