import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { ResenaEntity } from '../../../domain/entities/ResenaEntity'
import { DomainError } from '../../../domain/errors/DomainError'

export interface EditarResenaInput {
  resenaId: string
  usuarioId: string
  calificacion?: number
  contenido?: string
  contieneSpoiler?: boolean
  esPublica?: boolean
  etiquetas?: string[]
}

export class EditarResena implements IUseCase<EditarResenaInput, any> {
  constructor(private readonly resenaRepo: IResenaRepository) {}

  async execute(input: EditarResenaInput) {
    const resenaData = await this.resenaRepo.findById(input.resenaId)
    if (!resenaData) throw new DomainError('Reseña no encontrada', 404)

    const resenaEntity = new ResenaEntity({
      id: resenaData.id,
      usuarioId: resenaData.usuarioId,
      animeId: resenaData.animeId,
      calificacion: resenaData.calificacion,
      contenido: resenaData.contenido,
      contieneSpoiler: resenaData.contieneSpoiler,
      esPublica: resenaData.esPublica,
      fechaVisto: resenaData.fechaVisto,
      etiquetas: resenaData.etiquetas,
      creadoEn: resenaData.creadoEn,
      editadoEn: resenaData.editadoEn,
    })

    resenaEntity.editar(input.usuarioId, {
      calificacion: input.calificacion,
      contenido: input.contenido,
      contieneSpoiler: input.contieneSpoiler,
      esPublica: input.esPublica,
      etiquetas: input.etiquetas,
    })

    return this.resenaRepo.upsert(resenaEntity.toData())
  }
}
