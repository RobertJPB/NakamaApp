import { Anime } from '../../../domain/entities/Anime'

export interface ListaItemDTO {
  id: string
  usuarioId: string
  animeId: string
  estados: string[]
  episodiosVistos: number
  esFavorito: boolean
  esPrivada: boolean
  notasPrivadas?: string
  actualizadoEn: Date
  anime?: Partial<Anime>
}
