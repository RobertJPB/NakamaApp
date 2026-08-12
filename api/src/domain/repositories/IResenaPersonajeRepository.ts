export interface IResenaPersonajeRepository {
  findByUsuarioYPersonaje(usuarioId: string, personajeId: string): Promise<any | null>
  crear(data: {
    usuarioId: string
    personajeId: string
    animeId: string
    calificacion: number
    contenido?: string
    contieneSpoiler?: boolean
  }): Promise<any>
}
