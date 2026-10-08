import { IListaRepository } from '../../../domain/repositories/IListaRepository'
import { LogrosUseCases } from '../logros/LogrosUseCases'
import { logger } from '../../../config/logger'

export interface AgregarAListaDTO {
  usuarioId: string
  animeId: string
  estado: string
  episodiosVistos?: number
  esPrivada?: boolean
  notasPrivadas?: string
}

export class AgregarALista {
  constructor(
    private readonly listaRepo: IListaRepository,
    private readonly logrosUseCases?: LogrosUseCases
  ) {}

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

    let logrosDesbloqueados: import('../../../domain/repositories/ILogroRepository').LogroDTO[] = []
    if (this.logrosUseCases) {
      const resultadosLogros = await Promise.all([
        this.logrosUseCases.verificarYOtorgarLogro(dto.usuarioId, 'PRIMERA_LISTA').catch((e) => {
          logger.error(e)
          return null
        }),
        this.logrosUseCases.verificarYOtorgarLogro(dto.usuarioId, 'DIEZ_COMPLETADOS').catch((e) => {
          logger.error(e)
          return null
        }),
        this.logrosUseCases
          .verificarYOtorgarLogro(dto.usuarioId, 'CINCUENTA_COMPLETADOS')
          .catch((e) => {
            logger.error(e)
            return null
          }),
      ])
      logrosDesbloqueados = resultadosLogros.filter(Boolean) as any
    }

    return { ...res, logrosDesbloqueados }
  }
}
