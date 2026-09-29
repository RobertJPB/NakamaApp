import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/axios'

interface Noticia {
  id: string
  titulo: string
  resumen: string
  urlOrigen: string
  imagenUrl: string
  fuente: string
  fechaPublicacion: string
}

export function useNoticias(limit = 5, variant: 'default' | 'popular' = 'default') {
  const { data: noticias = [], isLoading, error } = useQuery({
    queryKey: ['noticias', variant, limit],
    queryFn: async () => {
      const endpoint = variant === 'popular' ? '/api/noticias/popular' : `/api/noticias?limit=${limit}`;
      const { data } = await api.get(endpoint)
      return data as Noticia[]
    },
    staleTime: 5 * 60 * 1000
  })

  return { noticias, cargando: isLoading, error }
}
