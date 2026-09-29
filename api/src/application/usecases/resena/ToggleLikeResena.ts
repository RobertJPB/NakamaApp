import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export interface ToggleLikeInput {
  usuarioId: string
  resenaId: string
}

export class ToggleLikeResena implements IUseCase<ToggleLikeInput, any> {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(input: ToggleLikeInput) {
    const resena = await this.resenaRepo.findById(input.resenaId)
    if (!resena) throw new DomainError('Reseña no encontrada', 404)
    return this.resenaRepo.toggleLike(input.usuarioId, input.resenaId)
  }
}
