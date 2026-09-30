import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/axios'

export function useAnimePopulares(pagina = 1) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['anime-populares', pagina],
    queryFn: async () => {
      const { data } = await api.get(`/api/animes/populares?page=${pagina}`)
      return Array.isArray(data) ? data : []
    }
  })

  return { 
    animes: data ?? [], 
    cargando: isLoading, 
    error: isError ? 'No se pudo cargar los animes' : null 
  }
}

export function useAnimeDetalle(externalId: string | null, initialData?: Record<string, unknown>) {
  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['anime', externalId],
    queryFn: async () => {
      if (!externalId) return null
      const { data } = await api.get(`/api/animes/${externalId}`)
      return data
    },
    enabled: !!externalId,
    initialData: initialData ? { anime: initialData, personajes: [], generos: [], stats: {} } : undefined
  })

  return { 
    detalle: data ?? (initialData ? { anime: initialData, personajes: [], generos: [], stats: {} } : null), 
    cargando: isLoading && !initialData, 
    isFetching, 
    error: isError ? 'No se pudo cargar el anime' : null, 
    recargar: refetch 
  }
}

export function prefetchAnimeDetalle(externalId: string) {
  // Petición silenciosa para llenar la caché (ahora puede delegarse al queryClient si es posible, pero esto mantiene compatibilidad)
  api.get(`/api/animes/${externalId}`).catch(() => {})
}

// Prefetch de detalles cuando una tarjeta está a punto de entrar al viewport (cubre touch/móvil,
// donde no hay hover). Cada elemento debe llevar `data-external-id` y ref={refForCard}.
// maxPrefetch limita las peticiones totales por página para no saturar el backend.
export function usePrefetchAnimeDetalleOnView(maxPrefetch = 12) {
  const observers = useRef(new Map<Element, IntersectionObserver>())
  const prefetched = useRef(new Set<string>())
  const limit = useRef(maxPrefetch)
  const queryClient = useQueryClient()

  const refForCard = useCallback((el: Element | null) => {
    if (!el) return
    const externalId = el.getAttribute('data-external-id')
    if (!externalId || prefetched.current.has(externalId)) return
    if (prefetched.current.size >= limit.current) return

    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && prefetched.current.size < limit.current) {
        prefetched.current.add(externalId)
        // Prefetch with React Query
        queryClient.prefetchQuery({
          queryKey: ['anime', externalId],
          queryFn: async () => {
            const { data } = await api.get(`/api/animes/${externalId}`)
            return data
          }
        })
        io.disconnect()
        observers.current.delete(el)
      }
    }, { rootMargin: '600px 0px', threshold: 0.01 })

    observers.current.set(el, io)
    io.observe(el)
  }, [queryClient])

  useEffect(() => {
    const obs = observers.current
    return () => obs.forEach(o => o.disconnect())
  }, [])

  return refForCard
}

export function useBusqueda(query: string) {
  const [debouncedQuery, setDebouncedQuery] = useState(query)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400)
    return () => clearTimeout(timer)
  }, [query])

  const { data, isLoading } = useQuery({
    queryKey: ['busqueda-animes', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery.trim()) return []
      const { data } = await api.get(`/api/animes?busqueda=${encodeURIComponent(debouncedQuery)}`)
      return data.animes ?? []
    },
    enabled: !!debouncedQuery.trim()
  })

  return { resultados: data ?? [], cargando: isLoading && !!query.trim() }
}

export function useMangaDetalle(externalId: string | null, initialData?: Record<string, unknown>) {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['manga', externalId],
    queryFn: async () => {
      if (!externalId) return null
      const res = await api.get(`/api/mangas/detalle/${externalId}`)
      return res.data
    },
    enabled: !!externalId,
    initialData: initialData ? { manga: initialData, generos: [], personajes: [] } : undefined
  })

  return { 
    detalle: data ?? (initialData ? { manga: initialData, generos: [], personajes: [] } : null), 
    cargando: isLoading && !initialData, 
    isFetching, 
    recargar: refetch 
  }
}
