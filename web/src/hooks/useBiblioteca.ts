import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'

export function useBiblioteca(usuarioId: string | null) {
  const queryClient = useQueryClient()
  const enabled = !!usuarioId

  const { data: lista = [], isLoading: cargandoLista } = useQuery({
    queryKey: ['biblioteca', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca/${usuarioId}`)
      return res.data.lista ?? []
    },
    enabled
  })

  const { data: stats = null, isLoading: cargandoStats } = useQuery({
    queryKey: ['biblioteca-stats', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca/${usuarioId}/stats`)
      return res.data.stats ?? null
    },
    enabled
  })

  const { data: columnas = [], isLoading: cargandoColumnas } = useQuery({
    queryKey: ['biblioteca-columnas', usuarioId],
    queryFn: async () => {
      const res = await api.get(`/api/biblioteca/${usuarioId}/columnas`)
      return res.data.columnas ?? []
    },
    enabled
  })

  const cargando = cargandoLista || cargandoStats || cargandoColumnas

  const cargar = () => {
    queryClient.invalidateQueries({ queryKey: ['biblioteca', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-stats', usuarioId] })
    queryClient.invalidateQueries({ queryKey: ['biblioteca-columnas', usuarioId] })
  }

  const agregar = async (animeId: string, estado: string, propietarioId?: string) => {
    await api.post('/api/biblioteca', { animeId, estado, propietarioId })
    cargar()
  }

  const actualizar = async (animeId: string, datos: Record<string, unknown>, propietarioId?: string) => {
    await api.put(`/api/biblioteca/${animeId}`, { ...datos, propietarioId })
    cargar()
  }

  const eliminar = async (animeId: string, propietarioId?: string, estado?: string) => {
    await api.delete(`/api/biblioteca/${animeId}`, { data: { propietarioId, estado } })
    cargar()
  }

  const toggleFavorito = async (animeId: string) => {
    const res = await api.post(`/api/biblioteca/${animeId}/favorito`)
    cargar()
    return res.data.esFavorito
  }

  const crearLista = async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
    await api.post('/api/biblioteca/columnas', datos)
    cargar()
  }

  const editarLista = async (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await api.put(`/api/biblioteca/columnas/${columnaId}`, datos)
    cargar()
  }

  const eliminarLista = async (columnaId: string) => {
    await api.delete(`/api/biblioteca/columnas/${columnaId}`)
    cargar()
  }

  return { lista, columnas, stats, cargando, agregar, actualizar, eliminar, toggleFavorito, crearLista, editarLista, eliminarLista }
}
