import { useQuery, useQueryClient } from '@tanstack/react-query'
import { bibliotecaApi } from '../features/biblioteca/api'

export function useBiblioteca(usuarioId: string | null) {
  const queryClient = useQueryClient()
  const enabled = !!usuarioId

  const { data: lista = [], isLoading: cargandoLista } = useQuery({
    queryKey: ['biblioteca', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getLista(usuarioId!)
      return res.data.lista ?? []
    },
    enabled
  })

  const { data: stats = null, isLoading: cargandoStats } = useQuery({
    queryKey: ['biblioteca-stats', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getStats(usuarioId!)
      return res.data.stats ?? null
    },
    enabled
  })

  const { data: columnas = [], isLoading: cargandoColumnas } = useQuery({
    queryKey: ['biblioteca-columnas', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getColumnas(usuarioId!)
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
    await bibliotecaApi.agregar({ animeId, estado, propietarioId })
    cargar()
  }

  const actualizar = async (animeId: string, datos: Record<string, unknown>, propietarioId?: string) => {
    await bibliotecaApi.actualizar(animeId, { ...datos, propietarioId })
    cargar()
  }

  const eliminar = async (animeId: string, propietarioId?: string, estado?: string) => {
    await bibliotecaApi.eliminar(animeId, { propietarioId, estado })
    cargar()
  }

  const toggleFavorito = async (animeId: string) => {
    const res = await bibliotecaApi.toggleFavorito(animeId)
    cargar()
    return res.data.esFavorito
  }

  const crearLista = async (datos: { nombre: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await bibliotecaApi.crearLista(datos)
    cargar()
  }

  const editarLista = async (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await bibliotecaApi.editarLista(columnaId, datos)
    cargar()
  }

  const eliminarLista = async (columnaId: string) => {
    await bibliotecaApi.eliminarLista(columnaId)
    cargar()
  }

  return { lista, columnas, stats, cargando, agregar, actualizar, eliminar, toggleFavorito, crearLista, editarLista, eliminarLista }
}
