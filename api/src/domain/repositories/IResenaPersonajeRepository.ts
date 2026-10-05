import { ResenaPersonaje } from '@prisma/client'

export interface IResenaPersonajeRepository {
  findByUsuarioYPersonaje(usuarioId: string, personajeId: string): Promise<ResenaPersonaje | null>
  crear(data: {
    usuarioId: string
    personajeId: string
    animeId: string
    calificacion: number
    contenido?: string
    contieneSpoiler?: boolean
  }): Promise<ResenaPersonaje>
}
