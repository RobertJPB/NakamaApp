import { useQuery, useQueryClient } from '@tanstack/react-query'
import { bibliotecaApi } from '../features/biblioteca/api'

export function useBibliotecaManga(usuarioId: string | null) {
  const queryClient = useQueryClient()
  const enabled = !!usuarioId

  const { data: lista = [], isLoading: cargandoLista } = useQuery({
    queryKey: ['biblioteca-manga', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getListaManga(usuarioId!)
      return res.data.lista ?? []
    },
    enabled
  })

  const { data: stats = null, isLoading: cargandoStats } = useQuery({
    queryKey: ['biblioteca-manga-stats', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getStatsManga(usuarioId!)
      return res.data.stats ?? null
    },
    enabled
  })

  const { data: columnas = [], isLoading: cargandoColumnas } = useQuery({
    queryKey: ['biblioteca-manga-columnas', usuarioId],
    queryFn: async () => {
      const res = await bibliotecaApi.getColumnasManga(usuarioId!)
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
    await bibliotecaApi.agregarManga({ mangaId, estado, propietarioId })
    cargar()
  }

  const actualizar = async (mangaId: string, datos: Record<string, unknown>, propietarioId?: string) => {
    await bibliotecaApi.actualizarManga(mangaId, { ...datos, propietarioId })
    cargar()
  }

  const eliminar = async (mangaId: string, propietarioId?: string, estado?: string) => {
    await bibliotecaApi.eliminarManga(mangaId, { propietarioId, estado })
    cargar()
  }

  const toggleFavorito = async (mangaId: string) => {
    const res = await bibliotecaApi.toggleFavoritoManga(mangaId)
    cargar()
    return res.data.esFavorito
  }

  const crearLista = async (datos: { nombre: string; descripcion?: string; imagenUrl?: string }) => {
    await bibliotecaApi.crearListaManga(datos)
    cargar()
  }

  const editarLista = async (columnaId: string, datos: { nombre?: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }) => {
    await bibliotecaApi.editarListaManga(columnaId, datos)
    cargar()
  }

  const eliminarLista = async (columnaId: string) => {
    await bibliotecaApi.eliminarListaManga(columnaId)
    cargar()
  }

  return { lista, columnas, stats, cargando, agregar, actualizar, eliminar, toggleFavorito, crearLista, editarLista, eliminarLista }
}
