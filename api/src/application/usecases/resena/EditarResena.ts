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

export class EditarResena implements IUseCase<
  EditarResenaInput,
  import('../../../domain/entities/ResenaEntity').ResenaEntityProps
> {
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

    resenaEntity.editar(input.usuarioId, {
      calificacion: input.calificacion,
      contenido: input.contenido,
      contieneSpoiler: input.contieneSpoiler,
      esPublica: input.esPublica,
      etiquetas: input.etiquetas,
    })

    const data = resenaEntity.toData()
    return this.resenaRepo.upsert({
      ...data,
      contenido: data.contenido || undefined,
      fechaVisto: data.fechaVisto || undefined,
      editadoEn: data.editadoEn || undefined,
    }) as any
  }
}
