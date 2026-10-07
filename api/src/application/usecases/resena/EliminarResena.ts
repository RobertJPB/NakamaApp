import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { ResenaEntity } from '../../../domain/entities/ResenaEntity'

export interface EliminarResenaInput {
  resenaId: string
  usuarioId: string
}

export class EliminarResena implements IUseCase<EliminarResenaInput, void> {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(input: EliminarResenaInput): Promise<void> {
    const resenaData = await this.resenaRepo.findById(input.resenaId)
    if (!resenaData) throw new DomainError('Reseña no encontrada', 404)

    const resenaEntity = new ResenaEntity({
      id: resenaData.id,
      usuarioId: resenaData.usuarioId,
      animeId: resenaData.animeId,
      calificacion: resenaData.calificacion,
      contenido: resenaData.contenido || undefined,
      contieneSpoiler: resenaData.contieneSpoiler,
      esPublica: resenaData.esPublica,
      fechaVisto:
        typeof resenaData.fechaVisto === 'string'
          ? new Date(resenaData.fechaVisto)
          : resenaData.fechaVisto,
      etiquetas: resenaData.etiquetas,
      creadoEn:
        typeof resenaData.creadoEn === 'string'
          ? new Date(resenaData.creadoEn)
          : resenaData.creadoEn,
      editadoEn:
        typeof resenaData.editadoEn === 'string'
          ? new Date(resenaData.editadoEn)
          : resenaData.editadoEn,
    })

    if (!resenaEntity.puedeSerEliminadaPor(input.usuarioId)) {
      throw new DomainError('No autorizado', 403)
    }

    await this.resenaRepo.delete(input.resenaId, input.usuarioId)
  }
}
