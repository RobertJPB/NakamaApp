import { api } from '../../lib/axios'

export const bibliotecaApi = {
  // ── Anime ──────────────────────────────────────────────
  getLista: (usuarioId: string) => api.get(`/api/biblioteca/${usuarioId}`),
  getStats: (usuarioId: string) => api.get(`/api/biblioteca/${usuarioId}/stats`),
  getColumnas: (usuarioId: string) => api.get(`/api/biblioteca/${usuarioId}/columnas`),
  agregar: (payload: unknown) => api.post('/api/biblioteca', payload),
  actualizar: (animeId: string, payload: unknown) => api.put(`/api/biblioteca/${animeId}`, payload),
  eliminar: (animeId: string, data: unknown) => api.delete(`/api/biblioteca/${animeId}`, { data }),
  toggleFavorito: (animeId: string) => api.post(`/api/biblioteca/${animeId}/favorito`),
  crearLista: (payload: unknown) => api.post('/api/biblioteca/columnas', payload),
  editarLista: (columnaId: string, payload: unknown) => api.put(`/api/biblioteca/columnas/${columnaId}`, payload),
  eliminarLista: (columnaId: string) => api.delete(`/api/biblioteca/columnas/${columnaId}`),
  // ── Manga ──────────────────────────────────────────────
  getListaManga: (usuarioId: string) => api.get(`/api/biblioteca-manga/${usuarioId}`),
  getStatsManga: (usuarioId: string) => api.get(`/api/biblioteca-manga/${usuarioId}/stats`),
  getColumnasManga: (usuarioId: string) => api.get(`/api/biblioteca-manga/${usuarioId}/columnas`),
  agregarManga: (payload: unknown) => api.post('/api/biblioteca-manga', payload),
  actualizarManga: (mangaId: string, payload: unknown) => api.put(`/api/biblioteca-manga/${mangaId}`, payload),
  eliminarManga: (mangaId: string, data: unknown) => api.delete(`/api/biblioteca-manga/${mangaId}`, { data }),
  toggleFavoritoManga: (mangaId: string) => api.post(`/api/biblioteca-manga/${mangaId}/favorito`),
  crearListaManga: (payload: unknown) => api.post('/api/biblioteca-manga/columnas', payload),
  editarListaManga: (columnaId: string, payload: unknown) => api.put(`/api/biblioteca-manga/columnas/${columnaId}`, payload),
  eliminarListaManga: (columnaId: string) => api.delete(`/api/biblioteca-manga/columnas/${columnaId}`),
  // ── Compartidas ────────────────────────────────────────
  aceptarInvitacion: (columnaId: string) => api.post('/api/biblioteca/aceptar', { columnaId }),
  getResenasUsuario: (usuarioId: string) => api.get(`/api/resenas/usuario/${usuarioId}`),
  buscarAnimes: (busqueda: string) => api.get(`/api/animes?busqueda=${encodeURIComponent(busqueda)}`),
  getAnime: (externalId: string | undefined) => api.get(`/api/animes/${externalId}`),
  invitar: (listaId: string) => api.post(`/api/biblioteca/invitar/${listaId}`),
  dejarDeGuardar: (listaId: string) => api.delete(`/api/biblioteca/columnas/${listaId}/guardar`),
  guardarLista: (listaId: string) => api.post(`/api/biblioteca/columnas/${listaId}/guardar`),
  // ── Comunidad ──────────────────────────────────────────
  getListasComunidad: (limit = 24) => api.get(`/api/biblioteca/comunidad/listas?limit=${limit}`),
  getListaPublica: (listaId: string) => api.get(`/api/biblioteca/listas/${listaId}`),
}
