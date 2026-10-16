import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IEventBus } from '../../../domain/events/IEventBus'
import { DomainError } from '../../../domain/errors/DomainError'

export interface ToggleLikeInput {
  usuarioId: string
  resenaId: string
}

export class ToggleLikeResena implements IUseCase<
  ToggleLikeInput,
  { accion: 'liked' | 'unliked' }
> {
  constructor(
    private readonly resenaRepo: IResenaRepository,
    private readonly eventBus: IEventBus
  ) {}

  async execute(input: ToggleLikeInput) {
    const resena = await this.resenaRepo.findById(input.resenaId)
    if (!resena) throw new DomainError('Reseña no encontrada', 404)

    const resultado = await this.resenaRepo.toggleLike(input.usuarioId, input.resenaId)

    if (resultado.accion === 'liked' && resena.usuarioId !== input.usuarioId) {
      await this.eventBus.publish({
        eventName: 'resena.likeada',
        occurredOn: new Date(),
        resenaId: resena.id,
        autorId: resena.usuarioId,
        usuarioId: input.usuarioId,
      })
    }

    return resultado
  }
}
