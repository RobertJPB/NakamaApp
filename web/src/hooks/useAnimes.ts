import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { animeApi } from '../features/anime/api'

export interface AnimeItem {
  externalId: string
  titulo: string
  tituloIngles?: string
  imagenUrl?: string
  banner?: string
  descripcion?: string
  episodios?: number
  anio?: number
  puntuacion?: number
  calificacionPromedio?: number | string
  generos?: string[]
  estado?: string
  tipo?: string
}

interface UseAnimesResult {
  animes: AnimeItem[]
  cargando: boolean
  error: string | null
  pagina: number
  setPagina: (p: number) => void
  totalPaginas: number
}

export function useAnimes(): UseAnimesResult {
  const [pagina, setPagina] = useState(1)

  const { data, isLoading, error } = useQuery({
    queryKey: ['animes-populares', pagina],
    queryFn: async () => {
      const res = await animeApi.populares(`?page=${pagina}&limit=32`) // de sobra: luego se quitan las temporadas repetidas
      return res.data
    },
    staleTime: 5 * 60 * 1000 // 5 minutes cache
  })

  return { 
    animes: data || [], 
    cargando: isLoading, 
    error: error ? 'No se pudo conectar con la API.' : null, 
    pagina, 
    setPagina, 
    totalPaginas: pagina < 3 ? 3 : pagina + 1 
  }
}
