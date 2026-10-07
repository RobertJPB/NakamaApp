import { PersonajeAnimeType } from '../../../infrastructure/external/kitsu/KitsuTypes'

export interface AnimeDetalleDTO {
  id: string
  titulo: string
  tituloJapones?: string
  tituloRomaji?: string
  sinopsis?: string | null
  imagenUrl?: string | null
  bannerUrl?: string | null
  tipo?: string | null
  estadoEmision?: string | null
  episodios?: number | null
  calificacionPromedio?: number | null
  fechaEstreno?: Date | null
  externalId: string
  generos: string[]
  resenas: unknown[] // or import { Resena } from '@prisma/client'
  stats: {
    viendo: number
    porVer: number
    favoritos: number
  }
}

export interface AnimeDetalleCompletoDTO {
  anime: AnimeDetalleDTO
  personajes: PersonajeAnimeType[]
}
