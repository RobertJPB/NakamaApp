import { IUseCase } from '../../interfaces/IUseCase'
import { IResenaRepository } from '../../../domain/repositories/IResenaRepository'
import { Resena } from '../../../domain/entities/Resena'
import { Calificacion } from '../../../domain/value-objects/Calificacion'
import { ContenidoTexto } from '../../../domain/value-objects/ContenidoTexto'
import { DomainError } from '../../../domain/errors/DomainError'
import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { ObtenerDetalleAnime } from '../anime/ObtenerDetalleAnime'
import { IEventBus } from '../../../domain/events/IEventBus'
import { ILogger, NoopLogger } from '../../ports/ILogger'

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

export class CrearResena implements IUseCase<CrearResenaInput, Resena> {
  private readonly logger: ILogger

  constructor(
    private readonly resenaRepo: IResenaRepository,
    private readonly eventBus: IEventBus,
    private readonly animeRepo?: IAnimeRepository,
    private readonly obtenerDetalleAnime?: ObtenerDetalleAnime,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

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
          if (!anime?.id) {
            throw new DomainError('El anime no fue encontrado', 404)
          }
          animeIdEnDb = anime.id
          externalId = anime.externalId
        } catch (extErr) {
          this.logger.warn(
            { err: extErr, animeId: animeIdEnDb },
            '[CrearResena] No se pudo obtener anime externo'
          )
          if (extErr instanceof DomainError) throw extErr
          throw new DomainError(
            'El anime no fue encontrado o el servicio externo no está disponible',
            404
          )
        }
      } else if (!isUuid) {
        throw new DomainError('El anime especificado no fue encontrado', 404)
      }
    }

    // 2. Pre-verificación de reseña existente
    const existente = await this.resenaRepo.findByUsuarioYAnime(input.usuarioId, animeIdEnDb)
    if (existente) throw new DomainError('Ya tienes una reseña para este anime', 409)

    const contenidoValido = input.contenido
      ? new ContenidoTexto(input.contenido, {
          minLength: 1,
          maxLength: 5_000,
          nombre: 'El contenido de la reseña',
        }).value
      : input.contenido

    // 3. Inserción atómica con resenaRepo.create (previene condición de carrera check-then-upsert)
    let resenaGuardada: Resena
    try {
      resenaGuardada = await this.resenaRepo.create({
        usuarioId: input.usuarioId,
        animeId: animeIdEnDb,
        calificacion: calificacion.value,
        contenido: contenidoValido,
        contieneSpoiler: input.contieneSpoiler,
        esPublica: input.esPublica,
        fechaVisto: input.fechaVisto ? new Date(input.fechaVisto) : undefined,
        etiquetas: input.etiquetas ?? [],
      })
    } catch (err: unknown) {
      const errorWithCode = err as { code?: string; message?: string }
      if (
        errorWithCode?.code === 'P2002' ||
        errorWithCode?.message?.includes('Unique constraint')
      ) {
        throw new DomainError('Ya tienes una reseña para este anime', 409)
      }
      throw err
    }

    // 4. Publicar evento de dominio para invalidación de caché y evaluación de logros desacoplada
    await this.eventBus.publish({
      eventName: 'resena.creada',
      occurredOn: new Date(),
      resenaId: resenaGuardada.id,
      usuarioId: input.usuarioId,
      animeId: animeIdEnDb,
      externalId,
    })

    return resenaGuardada
  }
}
