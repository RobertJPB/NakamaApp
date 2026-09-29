import { IResenaPersonajeRepository } from '../../../domain/repositories/IResenaPersonajeRepository'
import { DomainError } from '../../../domain/errors/DomainError'

interface Input {
  usuarioId: string
  personajeId: string
  animeId: string
  calificacion: number
  contenido?: string
  contieneSpoiler?: boolean
}

export class CrearResenaPersonaje {
  constructor(private readonly resenaPersonajeRepo: IResenaPersonajeRepository) {}

  async execute(input: Input) {
    if (input.calificacion < 1 || input.calificacion > 10) {
      throw new DomainError('La calificación debe estar entre 1 y 10', 400)
    }

    const existente = await this.resenaPersonajeRepo.findByUsuarioYPersonaje(
      input.usuarioId,
      input.personajeId
    )

    if (existente) {
      throw new DomainError('Ya has reseñado a este personaje', 400)
    }

    return this.resenaPersonajeRepo.crear(input)
  }
}
