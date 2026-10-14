import {
  IUsuarioBloqueosRepository,
  IUsuarioCrudRepository,
  IUsuarioSocialRepository,
} from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { IEventBus } from '../../../domain/events/IEventBus'

export interface ToggleSeguirDTO {
  seguidorId: string
  seguidoId: string
}

export class ToggleSeguir {
  constructor(
    private readonly usuarioRepo: IUsuarioCrudRepository &
      IUsuarioBloqueosRepository &
      IUsuarioSocialRepository,
    private readonly eventBus: IEventBus
  ) {}

  async execute(dto: ToggleSeguirDTO) {
    if (dto.seguidorId === dto.seguidoId) {
      throw new DomainError('No puedes seguirte a ti mismo', 400)
    }

    const usuarioObjetivo = await this.usuarioRepo.findById(dto.seguidoId)
    if (!usuarioObjetivo) throw new DomainError('Usuario no encontrado', 404)

    const bloqueados = await this.usuarioRepo.getBloqueados(dto.seguidorId)
    if (bloqueados.includes(dto.seguidoId)) {
      throw new DomainError('No puedes seguir a este usuario', 403)
    }

    const resultado = await this.usuarioRepo.toggleSeguir(dto.seguidorId, dto.seguidoId)

    if (resultado.accion === 'seguido') {
      await this.eventBus.publish({
        eventName: 'usuario.seguido',
        occurredOn: new Date(),
        seguidoId: dto.seguidoId,
        seguidorId: dto.seguidorId,
      })
    }

    return resultado
  }
}
