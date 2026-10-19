/* eslint-disable @typescript-eslint/no-explicit-any */
export interface KitsuResource<TAttributes = any, TRelationships = any> {
  id: string
  type: string
  attributes: TAttributes
  relationships?: TRelationships
}

export interface KitsuResponse<TData = KitsuResource | KitsuResource[], TIncluded = KitsuResource> {
  data: TData
  included?: TIncluded[]
  meta?: Record<string, any>
}

export interface KitsuPaginatedResponse<TData = KitsuResource, TIncluded = KitsuResource> {
  data: TData[]
  included?: TIncluded[]
  meta?: { count?: number } & Record<string, any>
}

export type PersonajeAnimeType = {
  id?: string
  externalId?: string
  nombre: string
  imagenUrl?: string
  rol?: string
}
