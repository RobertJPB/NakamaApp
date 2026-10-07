export type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

export interface Anime {
  id: string
  externalId: string
  titulo: string
  tituloJapones?: string
  tituloRomaji?: string
  imagenUrl?: string
  bannerUrl?: string
  sinopsis?: string
  estadoEmision?: string
  episodios?: number
  duracionMin?: number
  temporada?: string
  anio?: number
  tipo?: string
  estudio?: string
  calificacionPromedio: number
  totalResenas: number
  totalEnListas: number
  autor?: string
  demografia?: string
  streamingLinks?: Json | unknown
  merchandisingTags?: string[]
  creadoEn: Date
  actualizadoEn: Date
}
