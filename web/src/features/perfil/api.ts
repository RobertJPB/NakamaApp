import { api } from '../../lib/axios'

export const perfilApi = {
  getPerfil: async (username: string) => {
    const res = await api.get(`/api/usuarios/${username}`)
    return res.data
  },
  getEstadisticas: async (username: string, period?: string) => {
    const url = period ? `/api/usuarios/${username}/estadisticas?period=${period}` : `/api/usuarios/${username}/estadisticas`
    const res = await api.get(url)
    return res.data
  },
  getActividad: async (username: string) => {
    const res = await api.get(`/api/usuarios/${username}/actividad`)
    return res.data.feed ?? []
  },
  seguirUsuario: async (usuarioId: string) => {
    const res = await api.post(`/api/usuarios/${usuarioId}/seguir`)
    return res.data
  },
  bloquearUsuario: async (usuarioId: string) => {
    const res = await api.post(`/api/usuarios/${usuarioId}/bloquear`)
    return res.data
  },
  equiparLogro: async (logroId: string | null) => {
    const res = await api.put('/api/usuarios/me', { logroDestacadoId: logroId })
    return res.data
  },
  getLogrosUsuario: async (usuarioId: string) => {
    const res = await api.get(`/api/logros/usuario/${usuarioId}`)
    // La API devuelve la lista directamente; se acepta también el formato envuelto { logros }
    return Array.isArray(res.data) ? res.data : (res.data?.logros ?? [])
  },
  getSiguiendo: async (usuarioId: string) => {
    const res = await api.get(`/api/usuarios/${usuarioId}/siguiendo`)
    return res.data
  },
  getSeguidores: async (usuarioId: string) => {
    const res = await api.get(`/api/usuarios/${usuarioId}/seguidores`)
    return res.data
  },
  toggleLike: async (tipo: 'resena' | 'publicacion', id: string) => {
    const res = await api.post(`/api/feed/${tipo}/${id}/like`)
    return res.data
  },
  buscarAnimes: async (busqueda: string) => {
    const res = await api.get(`/api/animes?busqueda=${encodeURIComponent(busqueda)}`)
    return res.data.animes ? res.data.animes.slice(0, 20) : []
  },
  getSugeridos: async (all = false) => {
    const res = await api.get(`/api/usuarios/sugeridos${all ? '?all=true' : ''}`)
    return res.data
  }
}

// Para las llamadas a Biblioteca y Reseñas dentro de Perfil
export const bibliotecaPerfilApi = {
  getBiblioteca: async (usuarioId: string) => {
    const res = await api.get(`/api/biblioteca/${usuarioId}`)
    return res.data.lista ?? []
  },
  getColumnas: async (usuarioId: string) => {
    const res = await api.get(`/api/biblioteca/${usuarioId}/columnas`)
    return res.data.columnas ?? []
  },
  actualizarColumnas: async (columnas: { id: string; nombre: string }[]) => {
    const res = await api.post('/api/biblioteca/columnas/bulk', { columnas })
    return res.data
  },
  crearLista: async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
    const res = await api.post('/api/biblioteca/columnas', datos)
    return res.data
  },
  agregarLista: async (payload: { animeId: string, estado: string, propietarioId: string, animeInfo: unknown }) => {
    const res = await api.post('/api/biblioteca', payload)
    return res.data
  },
  eliminarLista: async (animeId: string, propietarioId: string, listaNombre: string) => {
    const res = await api.post(`/api/biblioteca/${animeId}/eliminar`, { propietarioId, listaNombre })
    return res.data
  }
}

export const resenasPerfilApi = {
  getResenas: async (usuarioId: string) => {
    const res = await api.get(`/api/resenas/usuario/${usuarioId}`)
    return res.data.resenas ?? []
  },
  eliminarResena: async (resenaId: string) => {
    const res = await api.delete(`/api/resenas/${resenaId}`)
    return res.data
  }
}
