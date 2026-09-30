import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'

export function useBibliotecaManga(usuarioId: string | null) {
  const queryClient = useQueryClient()
  const enabled = !!usuarioId

  const { data: lista = [], isLoading: cargandoLista } = useQuery({
    queryKey: ['biblioteca-manga', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca-manga/${usuarioId}`)
      return res.data.lista ?? []
    },
    enabled
  })

  const { data: stats = null, isLoading: cargandoStats } = useQuery({
    queryKey: ['biblioteca-manga-stats', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca-manga/${usuarioId}/stats`)
      return res.data.stats ?? null
    },
    enabled
  })

  const { data: columnas = [], isLoading: cargandoColumnas } = useQuery({
    queryKey: ['biblioteca-manga-columnas', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca-manga/${usuarioId}/columnas`)
      return res.data.columnas ?? []
    },
    enabled
  })

  const cargando = cargandoLista || cargandoStats || cargandoColumnas

  const cargar = () => {
    queryClient.invalidateQueries({ queryKey: ['biblioteca-manga', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-manga-stats', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-manga-columnas', usuarioId] })
  }

  const agregar = async (mangaId: string, estado: string, propietarioId?: string) => {
    await api.post('/api/biblioteca-manga', { mangaId, estado, propietarioId })
    cargar()
  }

  const actualizar = async (mangaId: string, datos: Record<string, unknown>, propietarioId?: string) => {
    await api.put(`/api/biblioteca-manga/${mangaId}`, { ...datos, propietarioId })
    cargar()
  }

  const eliminar = async (mangaId: string, propietarioId?: string, estado?: string) => {
    await api.delete(`/api/biblioteca-manga/${mangaId}`, { data: { propietarioId, estado } })
    cargar()
  }

  const toggleFavorito = async (mangaId: string) => {
    const res = await api.post(`/api/biblioteca-manga/${mangaId}/favorito`)
    cargar()
    return res.data.esFavorito
  }

  const crearLista = async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
    await api.post('/api/biblioteca-manga/columnas', datos)
    cargar()
  }

  const editarLista = async (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await api.put(`/api/biblioteca-manga/columnas/${columnaId}`, datos)
    cargar()
  }

  const eliminarLista = async (columnaId: string) => {
    await api.delete(`/api/biblioteca-manga/columnas/${columnaId}`)
    cargar()
  }

  return { lista, columnas, stats, cargando, agregar, actualizar, eliminar, toggleFavorito, crearLista, editarLista, eliminarLista }
}
