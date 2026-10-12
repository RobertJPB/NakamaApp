import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { Calificacion } from '../../../domain/value-objects/Calificacion'
import { DomainError } from '../../../domain/errors/DomainError'
import { ICache } from '../../../domain/cache/ICache'
import { LogrosUseCases } from '../logros/LogrosUseCases'
import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { ObtenerDetalleAnime } from '../anime/ObtenerDetalleAnime'
import { EvaluadorLogrosService } from '../../services/EvaluadorLogrosService'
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
    private readonly logrosUseCases?: LogrosUseCases,
    private readonly animeRepo?: IAnimeRepository,
    private readonly obtenerDetalleAnime?: ObtenerDetalleAnime,
    private readonly evaluadorLogros?: EvaluadorLogrosService
  ) {}

  async execute(input: CrearResenaInput) {
    const calificacion = new Calificacion(input.calificacion)

    let animeIdEnDb = input.animeId
    let externalId = input.animeExternalId || input.animeId

    if (this.obtenerDetalleAnime && animeIdEnDb && !animeIdEnDb.includes('-')) {
      const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
      animeIdEnDb = anime.id
      externalId = anime.externalId
    } else if (this.animeRepo && animeIdEnDb) {
      const anime = await this.animeRepo.findById(animeIdEnDb)
      if (anime) externalId = anime.externalId
    }

    const existente = await this.resenaRepo.findByUsuarioYAnime(input.usuarioId, animeIdEnDb)
    if (existente) throw new DomainError('Ya tienes una reseña para este anime', 409)

    const resenaGuardada = await this.resenaRepo.upsert({
      usuarioId: input.usuarioId,
      animeId: animeIdEnDb,
      calificacion: calificacion.value,
      contenido: input.contenido,
      contieneSpoiler: input.contieneSpoiler,
      esPublica: input.esPublica,
      fechaVisto: input.fechaVisto ? new Date(input.fechaVisto) : undefined,
      etiquetas: input.etiquetas ?? [],
    })

    // Invalidate the cache for this anime so the new review appears immediately
    if (externalId) {
      this.animeCache.delete(`detalle_exec_${externalId}`)
    } else {
      this.animeCache.delete(`detalle_exec_${animeIdEnDb}`)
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

    if (this.evaluadorLogros) {
      this.evaluadorLogros.evaluarLogros(input.usuarioId, this.logrosUseCases).catch(() => {})
    }

    await this.feedCache.invalidate(input.usuarioId)
    return { ...resenaGuardada, logrosDesbloqueados }
  }
}

