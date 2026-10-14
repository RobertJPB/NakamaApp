import { IListaRepository } from '../../../domain/repositories/IListaRepository'
import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { ICache } from '../../../domain/cache/ICache'
import { LogrosUseCases } from '../logros/LogrosUseCases'
import { EvaluadorLogrosService } from '../../services/EvaluadorLogrosService'
import { ILogger, NoopLogger } from '../../ports/ILogger'
import { LogroDTO } from '../../../domain/repositories/ILogroRepository'

export interface AgregarAListaDTO {
  usuarioId: string
  animeId: string
  estado: string
  episodiosVistos?: number
  esPrivada?: boolean
  notasPrivadas?: string
}

export class AgregarALista {
  private readonly logger: ILogger

  constructor(
    private readonly listaRepo: IListaRepository,
    private readonly logrosUseCases?: LogrosUseCases,
    private readonly animeRepo?: IAnimeRepository,
    private readonly animeCache?: ICache<string, unknown>,
    private readonly evaluadorLogros?: EvaluadorLogrosService,
    logger?: ILogger
  ) {
    this.logger = logger || new NoopLogger()
  }

  async execute(dto: AgregarAListaDTO) {
    const actual = await this.listaRepo.findEntrada(dto.usuarioId, dto.animeId)
    let estados = actual?.estados ?? []

    if (estados.includes(dto.estado)) {
      estados = estados.filter((e) => e !== dto.estado)
    } else {
      estados = [...estados, dto.estado]
    }

    const res = await this.listaRepo.upsert({
      usuarioId: dto.usuarioId,
      animeId: dto.animeId,
      estados: estados,
      episodiosVistos: dto.episodiosVistos ?? actual?.episodiosVistos ?? 0,
      esPrivada: dto.esPrivada ?? actual?.esPrivada ?? false,
      notasPrivadas: dto.notasPrivadas ?? actual?.notasPrivadas,
    })

    if (this.animeRepo && this.animeCache && dto.animeId) {
      const animeDb = await this.animeRepo.findById(dto.animeId)
      if (animeDb?.externalId) {
        this.animeCache.delete(`detalle_exec_${animeDb.externalId}`)
      }
    }

    let logrosDesbloqueados: LogroDTO[] = []
    if (this.logrosUseCases) {
      const resultadosLogros = await Promise.all([
        this.logrosUseCases.verificarYOtorgarLogro(dto.usuarioId, 'PRIMERA_LISTA').catch((e) => {
          this.logger.error(e)
          return null
        }),
        this.logrosUseCases.verificarYOtorgarLogro(dto.usuarioId, 'DIEZ_COMPLETADOS').catch((e) => {
          this.logger.error(e)
          return null
        }),
        this.logrosUseCases
          .verificarYOtorgarLogro(dto.usuarioId, 'CINCUENTA_COMPLETADOS')
          .catch((e) => {
            this.logger.error(e)
            return null
          }),
      ])
      logrosDesbloqueados = resultadosLogros.filter((l): l is LogroDTO => l !== null)
    }

    if (this.evaluadorLogros) {
      this.evaluadorLogros.evaluarLogros(dto.usuarioId, this.logrosUseCases).catch(() => {})
    }

    return { ...res, logrosDesbloqueados }
  }
}

