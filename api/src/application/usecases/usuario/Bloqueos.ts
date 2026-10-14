import {
  IUsuarioBloqueosRepository,
  IUsuarioCrudRepository,
} from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class BloquearUsuario {
  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository & IUsuarioBloqueosRepository
  ) {}

  async execute(bloqueadorId: string, bloqueadoId: string): Promise<void> {
    if (bloqueadorId === bloqueadoId) {
      throw new DomainError('No puedes bloquearte a ti mismo', 400)
    }
    const objetivo = await this.usuarioRepo.findById(bloqueadoId)
    if (!objetivo) throw new DomainError('Usuario no encontrado', 404)

    await this.usuarioRepo.bloquearUsuario(bloqueadorId, bloqueadoId)
  }
}

export class DesbloquearUsuario {
  constructor(private readonly usuarioRepo: IUsuarioBloqueosRepository) {}

  async execute(bloqueadorId: string, bloqueadoId: string): Promise<void> {
    await this.usuarioRepo.desbloquearUsuario(bloqueadorId, bloqueadoId)
  }
}

export class ListarBloqueados {
  constructor(private readonly usuarioRepo: IUsuarioBloqueosRepository) {}

  /** Usuarios que `usuarioId` ha bloqueado (solo esa dirección). */
  async execute(usuarioId: string) {
    return this.usuarioRepo.listarBloqueados(usuarioId)
  }
}

/** Comprueba si hay bloqueo en cualquier dirección entre dos usuarios. */
export class ComprobarBloqueo {
  constructor(private readonly usuarioRepo: IUsuarioBloqueosRepository) {}

  async execute(a: string, b: string): Promise<boolean> {
    if (a === b) return false
    const bloqueados = await this.usuarioRepo.getBloqueados(a)
    return bloqueados.includes(b)
  }
}
