import { ResenaCreadaEvent } from '../../../domain/events/DomainEvents'
import { ICache } from '../../../domain/cache/ICache'
import { IFeedCache } from '../../../domain/cache/IFeedCache'
import { EvaluadorLogrosService } from '../../../application/services/EvaluadorLogrosService'
import { LogrosUseCases } from '../../../application/usecases/logros/LogrosUseCases'
import { logger } from '../../../config/logger'

export class ResenaCreadaHandler {
  constructor(
    private readonly animeCache: ICache<string, unknown>,
    private readonly feedCache: IFeedCache,
    private readonly evaluadorLogros?: EvaluadorLogrosService,
    private readonly logrosUseCases?: LogrosUseCases
  ) {}

  async handle(event: ResenaCreadaEvent): Promise<void> {
    try {
      if (event.externalId) {
        this.animeCache.delete(`detalle_exec_${event.externalId}`)
      } else {
        this.animeCache.delete(`detalle_exec_${event.animeId}`)
      }
    } catch (err) {
      logger.error({ err, event }, '[ResenaCreadaHandler] Error invalidando cache anime')
    }

    try {
      await this.feedCache.invalidate(event.usuarioId)
    } catch (err) {
      logger.error({ err, event }, '[ResenaCreadaHandler] Error invalidando cache feed')
    }

    if (this.evaluadorLogros) {
      this.evaluadorLogros.evaluarLogros(event.usuarioId, this.logrosUseCases).catch((err) => {
        logger.error(
          { err, usuarioId: event.usuarioId },
          '[ResenaCreadaHandler] Error evaluando logros'
        )
      })
    } else if (this.logrosUseCases) {
      this.logrosUseCases.verificarYOtorgarLogro(event.usuarioId, 'CINCO_RESENAS').catch((e) => {
        logger.error(
          { err: e, usuarioId: event.usuarioId },
          '[ResenaCreadaHandler] Error verificando logro CINCO_RESENAS'
        )
      })
    }
  }
}
