import { api } from '../../lib/axios'

export interface MerchandisingItem {
  titulo: string
  descripcion?: string
  precio?: string
  imagen?: string
  url: string
  tienda?: string
  tipoCss?: string
  categoria?: 'mangas' | 'posters' | 'figuras' | 'ropa'
}

export const merchandisingApi = {
  search: async (tituloAnime: string, imagenAnime = '', limit = 50) => {
    const res = await api.get<{ data: MerchandisingItem[] }>('/api/merchandising/search', {
      params: {
        q: tituloAnime,
        img: imagenAnime,
        limit,
      },
    })
    return res.data
  },
  mangasPorAnime: async (anime: string, limit = 20) => {
    const res = await api.get<{ data: MerchandisingItem[] }>('/api/merchandising/mangas-por-anime', {
      params: { anime, limit },
    })
    return res.data
  },
  tendencias: async () => {
    const res = await api.get<{ data: MerchandisingItem[] }>('/api/merchandising/tendencias')
    return res.data
  },
}
