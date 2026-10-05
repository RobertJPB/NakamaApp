export interface KitsuResource {
  id: string
  type: string
  attributes: Record<string, any>
  relationships?: Record<string, any>
}

export interface KitsuResponse {
  data: KitsuResource | KitsuResource[]
  included?: KitsuResource[]
  meta?: Record<string, any>
}

export interface KitsuPaginatedResponse {
  data: KitsuResource[]
  included?: KitsuResource[]
  meta?: { count?: number } & Record<string, any>
}
