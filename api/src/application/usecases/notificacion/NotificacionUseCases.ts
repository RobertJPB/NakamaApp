import { INotificacionRepository } from '../../../domain/repositories/INotificacionRepository'
import { IUsuarioBloqueosRepository } from '../../../domain/repositories/IUsuarioRepository'

export class ListarNotificaciones {
  constructor(
    private readonly notificacionRepo: INotificacionRepository,
    private readonly usuarioRepo?: IUsuarioBloqueosRepository
  ) {}

  async execute(usuarioId: string, blockedIds?: string[]) {
    let ids = blockedIds
    if (!ids && this.usuarioRepo) {
      ids = await this.usuarioRepo.getBloqueados(usuarioId)
    }
    return this.notificacionRepo.listar(usuarioId, ids)
  }
}

export class MarcarTodasLeidas {
  constructor(private readonly notificacionRepo: INotificacionRepository) {}

  async execute(usuarioId: string) {
    await this.notificacionRepo.marcarTodasLeidas(usuarioId)
  }
}

export class MarcarLeida {
  constructor(private readonly notificacionRepo: INotificacionRepository) {}

  async execute(id: string, usuarioId: string) {
    await this.notificacionRepo.marcarLeida(id, usuarioId)
  }
}
