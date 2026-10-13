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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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

    // 1. Resolver el anime preferentemente desde la base de datos local (evita depender de Kitsu)
    if (this.animeRepo && animeIdEnDb) {
      const isUuid = UUID_REGEX.test(animeIdEnDb)
      const animeLocal = isUuid
        ? await this.animeRepo.findById(animeIdEnDb)
        : await this.animeRepo.findByExternalId(animeIdEnDb)

      if (animeLocal) {
        animeIdEnDb = animeLocal.id
        externalId = animeLocal.externalId
      } else if (!isUuid && this.obtenerDetalleAnime) {
        // Fallback solo si es un ID externo que aún no ha sido indexado localmente
        try {
          const { anime } = await this.obtenerDetalleAnime.execute(String(animeIdEnDb))
          animeIdEnDb = anime.id
          externalId = anime.externalId
        } catch (extErr) {
          logger.warn({ err: extErr, animeId: animeIdEnDb }, '[CrearResena] No se pudo obtener anime externo')
        }
      }
    }

    // 2. Pre-verificación de reseña existente
    const existente = await this.resenaRepo.findByUsuarioYAnime(input.usuarioId, animeIdEnDb)
    if (existente) throw new DomainError('Ya tienes una reseña para este anime', 409)

    // 3. Inserción atómica con resenaRepo.create (previene condición de carrera check-then-upsert)
    let resenaGuardada: any
    try {
      resenaGuardada = await this.resenaRepo.create({
        usuarioId: input.usuarioId,
        animeId: animeIdEnDb,
        calificacion: calificacion.value,
        contenido: input.contenido,
        contieneSpoiler: input.contieneSpoiler,
        esPublica: input.esPublica,
        fechaVisto: input.fechaVisto ? new Date(input.fechaVisto) : undefined,
        etiquetas: input.etiquetas ?? [],
      })
    } catch (err: any) {
      if (err?.code === 'P2002' || err?.message?.includes('Unique constraint')) {
        throw new DomainError('Ya tienes una reseña para este anime', 409)
      }
      throw err
    }

    // Invalidar caché de detalle para reflejar la nueva reseña inmediatamente
    if (externalId) {
      this.animeCache.delete(`detalle_exec_${externalId}`)
    } else {
      this.animeCache.delete(`detalle_exec_${animeIdEnDb}`)
    }

    // 4. Mecanismo unificado de logros con logging
    let logrosDesbloqueados: any[] = []
    if (this.evaluadorLogros) {
      this.evaluadorLogros.evaluarLogros(input.usuarioId, this.logrosUseCases).catch((err) => {
        logger.error({ err, usuarioId: input.usuarioId }, '[CrearResena] Error evaluando logros')
      })
    } else if (this.logrosUseCases) {
      const resultado = await this.logrosUseCases
        .verificarYOtorgarLogro(input.usuarioId, 'CINCO_RESENAS')
        .catch((e) => {
          logger.error({ err: e, usuarioId: input.usuarioId }, '[CrearResena] Error verificando logro CINCO_RESENAS')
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

