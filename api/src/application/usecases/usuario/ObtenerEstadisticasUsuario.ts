import {
  IEstadisticasRepository,
  EstadisticasUsuario,
} from '../../../domain/repositories/IEstadisticasRepository'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class ObtenerEstadisticasUsuario {
  constructor(
    private estadisticasRepo: IEstadisticasRepository,
    private usuarioRepo: IUsuarioRepository
  ) {}

  async ejecutar(username: string, periodo?: string): Promise<EstadisticasUsuario> {
    const usuario = await this.usuarioRepo.findByUsername(username)
    if (!usuario) {
      throw new DomainError('Usuario no encontrado', 404)
    }

    return await this.estadisticasRepo.obtenerPorUsuarioYAnio(usuario.id, periodo)
  }
}
