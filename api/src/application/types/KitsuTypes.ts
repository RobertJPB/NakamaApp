export interface KitsuAttributes {
  canonicalTitle?: string
  titles?: { en?: string; en_jp?: string; en_us?: string; ja_jp?: string }
  posterImage?: {
    original?: string
    large?: string
    medium?: string
    small?: string
    tiny?: string
  }
  coverImage?: { original?: string; large?: string; small?: string; tiny?: string }
  synopsis?: string
  description?: string
  status?: string
  episodeCount?: number
  episodeLength?: number
  startDate?: string
  showType?: string
  averageRating?: string
  youtubeVideoId?: string
  nsfw?: boolean
  mangaType?: string
  chapterCount?: number
  volumeCount?: number
  name?: string
  names?: { en?: string; ja_jp?: string }
  canonicalName?: string
  image?: { original?: string; large?: string; medium?: string; small?: string }
  role?: string
  title?: string
  slug?: string
  externalSite?: string
  [key: string]: unknown
}

export interface KitsuRelationships {
  categories?: { data?: KitsuResource[] }
  mediaCharacters?: { data?: KitsuResource[] }
  character?: { data?: KitsuResource }
  [key: string]: unknown
}

export interface KitsuResource<
  TAttributes extends Record<string, unknown> = KitsuAttributes,
  TRelationships extends Record<string, unknown> = KitsuRelationships,
> {
  id: string
  type: string
  attributes: TAttributes
  relationships?: TRelationships
  role?: string
}

export interface KitsuResponse<TData = KitsuResource | KitsuResource[], TIncluded = KitsuResource> {
  data: TData
  included?: TIncluded[]
  meta?: Record<string, unknown>
}

export interface KitsuPaginatedResponse<TData = KitsuResource, TIncluded = KitsuResource> {
  data: TData[]
  included?: TIncluded[]
  meta?: { count?: number } & Record<string, unknown>
}

export type PersonajeAnimeType = {
  id?: string
  externalId?: string
  nombre: string
  imagenUrl?: string | null
  rol?: string
}
