import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { Calificacion } from '../../../domain/value-objects/Calificacion'
import { DomainError } from '../../../domain/errors/DomainError'
import { ICache } from '../../../domain/cache/ICache'
import { LogrosUseCases } from '../logros/LogrosUseCases'
import { logger } from '../../../config/logger'

export interface CrearResenaInput {
  usuarioId: string
  animeId: string
  calificacion: number
  contenido?: string
  contieneSpoiler: boolean
  esPublica: boolean
  fechaVisto?: Date | string
  etiquetas?: string[]
  animeExternalId?: string
}

export class CrearResena implements IUseCase<CrearResenaInput, any> {
  constructor(
    private readonly resenaRepo: IResenaRepository,
    private readonly feedCache: IFeedCache,
    private readonly animeCache: ICache<string, any>,
    private readonly logrosUseCases?: LogrosUseCases
  ) {}

  async execute(input: CrearResenaInput) {
    const calificacion = new Calificacion(input.calificacion)

    const existente = await this.resenaRepo.findByUsuarioYAnime(input.usuarioId, input.animeId)
    if (existente) throw new DomainError('Ya tienes una reseña para este anime', 409)

    const resenaGuardada = await this.resenaRepo.upsert({
      usuarioId: input.usuarioId,
      animeId: input.animeId,
      calificacion: calificacion.value,
      contenido: input.contenido,
      contieneSpoiler: input.contieneSpoiler,
      esPublica: input.esPublica,
      fechaVisto: input.fechaVisto ? new Date(input.fechaVisto) : undefined,
      etiquetas: input.etiquetas ?? [],
    })

    // Invalidate the cache for this anime so the new review appears immediately
    if (input.animeExternalId) {
      this.animeCache.delete(`detalle_exec_${input.animeExternalId}`)
    } else {
      // Fallback en caso de que se pase el externalId directamente en animeId (por legacy)
      this.animeCache.delete(`detalle_exec_${input.animeId}`)
    }

    let logrosDesbloqueados: any[] = []
    if (this.logrosUseCases) {
      // Verificar logros comunes de reseña de forma asíncrona pero esperando los que otorguen
      const resultado = await this.logrosUseCases
        .verificarYOtorgarLogro(input.usuarioId, 'CINCO_RESENAS')
        .catch((e) => {
          logger.error(e)
          return null
        })
      if (resultado) {
        logrosDesbloqueados.push(resultado)
      }
    }

    await this.feedCache.invalidate(input.usuarioId)
    return { ...resenaGuardada, logrosDesbloqueados }
  }
}
