import { IUsuarioCrudRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { CURRENT_TERMS_VERSION } from '../../../config/legal'
import { Usuario } from '../../../domain/entities/Usuario'

export interface AceptarTerminosInput {
  userId: string
  terminosVersion: string
  edadConfirmada: boolean
}

export class AceptarTerminos {
  constructor(private readonly usuarioRepo: IUsuarioCrudRepository) {}

  async execute(input: AceptarTerminosInput): Promise<Usuario> {
    if (!input.userId) {
      throw new DomainError('Usuario no autenticado', 401)
    }

    if (input.edadConfirmada !== true) {
      throw new DomainError('Debes confirmar que cumples con la edad mínima requerida', 400)
    }

    // La fecha SIEMPRE la genera el servidor (inmutable)
    const fechaServidor = new Date()

    return this.usuarioRepo.aceptarTerminos(
      input.userId,
      CURRENT_TERMS_VERSION,
      fechaServidor
    )
  }
}
