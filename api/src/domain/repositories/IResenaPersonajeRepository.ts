export interface ResenaPersonajeEntity {
  id: string
  usuarioId: string
  personajeId: string
  animeId?: string | null
  calificacion: number
  contenido?: string | null
  contieneSpoiler: boolean
  creadoEn: Date
}

export interface IResenaPersonajeRepository {
  findByUsuarioYPersonaje(
    usuarioId: string,
    personajeId: string
  ): Promise<ResenaPersonajeEntity | null>
  crear(data: {
    usuarioId: string
    personajeId: string
    animeId: string
    calificacion: number
    contenido?: string
    contieneSpoiler?: boolean
  }): Promise<ResenaPersonajeEntity>
}
