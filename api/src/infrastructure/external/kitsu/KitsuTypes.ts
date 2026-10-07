export interface KitsuResource {
  id: string
  type: string
  attributes: Record<string, unknown>
  relationships?: Record<string, unknown>
}

export interface KitsuResponse {
  data: KitsuResource | KitsuResource[]
  included?: KitsuResource[]
  meta?: Record<string, unknown>
}

export interface KitsuPaginatedResponse {
  data: KitsuResource[]
  included?: KitsuResource[]
  meta?: { count?: number } & Record<string, unknown>
}

export type PersonajeAnimeType = {
  id?: string
  externalId?: string
  nombre: string
  imagenUrl?: string
  rol?: string
}
