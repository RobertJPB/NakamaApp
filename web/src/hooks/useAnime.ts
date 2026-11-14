import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { animeApi } from '../features/anime/api'

export function useAnimePopulares(pagina = 1) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['anime-populares', pagina],
    queryFn: async () => {
      const { data } = await animeApi.populares(`?page=${pagina}`)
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
      const { data } = await animeApi.getAnime(externalId)
      return data
    },
    enabled: !!externalId,
    // placeholderData y no initialData: con initialData y el staleTime global de 5 min la ficha
    // se quedaba con los datos parciales de la lista (sin sinopsis, géneros ni personajes) y no se pedía el detalle
    placeholderData: initialData ? { anime: initialData, personajes: [], generos: [], stats: {} } : undefined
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
  animeApi.prefetch(externalId)
}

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
        queryClient.prefetchQuery({
          queryKey: ['anime', externalId],
          queryFn: async () => {
            const { data } = await animeApi.getAnime(externalId)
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
      const { data } = await animeApi.buscar(debouncedQuery)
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
      const res = await animeApi.getMangaDetalle(externalId)
      return res.data
    },
    enabled: !!externalId,
    placeholderData: initialData ? { manga: initialData, generos: [], personajes: [] } : undefined
  })

  return { 
    detalle: data ?? (initialData ? { manga: initialData, generos: [], personajes: [] } : null), 
    cargando: isLoading && !initialData, 
    isFetching, 
    recargar: refetch 
  }
}
