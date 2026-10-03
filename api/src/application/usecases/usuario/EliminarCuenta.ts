import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class EliminarCuenta {
  constructor(private readonly usuarioRepo: IUsuarioRepository) {}

  async execute(usuarioId: string): Promise<void> {
    const usuario = await this.usuarioRepo.findByIdRaw(usuarioId)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    // Aquí supabase auth admin debería borrar al usuario en la capa infra,
    // o el frontend debe desloguearlo. A nivel base de datos:
    await this.usuarioRepo.delete(usuarioId)
  }
}
