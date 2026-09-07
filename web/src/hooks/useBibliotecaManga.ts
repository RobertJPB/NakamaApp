import { useState, useEffect, useCallback } from 'react'
import { api, getCached } from '../lib/axios'

export function useBibliotecaManga(usuarioId: string | null) {
  const [lista,    setLista]    = useState<any[]>(() => {
    if (!usuarioId) return []
    return getCached(`/api/biblioteca-manga/${usuarioId}`)?.lista ?? []
  })
  const [stats,    setStats]    = useState<any>(() => {
    if (!usuarioId) return null
    return getCached(`/api/biblioteca-manga/${usuarioId}/stats`)?.stats ?? null
  })
  const [columnas, setColumnas] = useState<any[]>(() => {
    if (!usuarioId) return []
    return getCached(`/api/biblioteca-manga/${usuarioId}/columnas`)?.columnas ?? []
  })
  const [cargando, setCargando] = useState(() => {
    if (!usuarioId) return false
    // Only show loading if nothing is cached
    return !getCached(`/api/biblioteca-manga/${usuarioId}`)
  })

  const cargar = useCallback(() => {
    if (!usuarioId) return
    setCargando(true)
    const timeout = setTimeout(() => setCargando(false), 5000)
    Promise.all([
      api.get(`/api/biblioteca-manga/${usuarioId}`),
      api.get(`/api/biblioteca-manga/${usuarioId}/stats`),
      api.get(`/api/biblioteca-manga/${usuarioId}/columnas`),
    ])
      .then(([listaRes, statsRes, columnasRes]) => {
        setLista(listaRes.data.lista ?? [])
        setStats(statsRes.data.stats ?? {})
        setColumnas(columnasRes.data.columnas ?? [])
      })
      .finally(() => {
        setCargando(false)
        clearTimeout(timeout)
      })
  }, [usuarioId])

  useEffect(() => { cargar() }, [cargar])

  const agregar = async (mangaId: string, estado: string, propietarioId?: string, animeInfo?: any) => {
    // Actualización optimista
    setLista(prev => {
      const existe = prev.find(e => e.mangaId === mangaId)
      if (existe) {
        const nuevosEstados = existe.estados.includes(estado) ? existe.estados : [...existe.estados, estado]
        return prev.map(e => e.mangaId === mangaId ? { ...e, estados: nuevosEstados } : e)
      } else {
        return [...prev, { mangaId, estados: [estado], episodiosVistos: 0, anime: animeInfo || { id: mangaId } }]
      }
    })

    await api.post('/api/biblioteca-manga', { mangaId, estado, propietarioId })
    cargar()
  }

  const actualizar = async (mangaId: string, datos: any, propietarioId?: string) => {
    await api.put(`/api/biblioteca-manga/${mangaId}`, { ...datos, propietarioId })
    cargar()
  }

  const eliminar = async (mangaId: string, propietarioId?: string, estado?: string) => {
    // Actualización optimista: Si 'estado' se provee, podríamos quitar solo ese estado, 
    // pero la API actual de eliminar borra todo el registro del anime.
    // Así que lo removemos optimísticamente.
    setLista(prev => prev.filter(e => e.mangaId !== mangaId))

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
