import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'
import { ICache } from '../../../domain/cache/ICache'
import { Anime } from '../../../domain/entities/Anime'
import { IUseCase } from '../../interfaces/IUseCase'

export interface ObtenerAnimesPopularesInput {
  page?: number
  perPage?: number
  genero?: string
  anio?: number
  tipo?: string
  demografia?: string
  temporada?: string
}

export class ObtenerAnimesPopulares implements IUseCase<
  ObtenerAnimesPopularesInput | number,
  Partial<Anime>[]
> {
  constructor(
    private readonly animeService: IAnimeExternalService,
    private readonly animeRepo: IAnimeRepository
  ) {}

  async execute(
    inputOrPage: ObtenerAnimesPopularesInput | number = 1,
    perPage = 22,
    genero?: string,
    anio?: number,
    tipo?: string,
    demografia?: string,
    temporada?: string
  ) {
    let p = 1
    let pp = 22
    let g = genero
    let a = anio
    let t = tipo
    let d = demografia
    let s = temporada

    if (typeof inputOrPage === 'object' && inputOrPage !== null) {
      p = inputOrPage.page ?? 1
      pp = inputOrPage.perPage ?? 22
      g = inputOrPage.genero
      a = inputOrPage.anio
      t = inputOrPage.tipo
      d = inputOrPage.demografia
      s = inputOrPage.temporada
    } else {
      p = typeof inputOrPage === 'number' ? inputOrPage : 1
      pp = perPage
    }

    const resultado = await this.animeService.obtenerPopulares(p, pp, g, a, t, d, s)

    if (resultado && resultado.length > 0) {
      await this.animeRepo.enriquecerConCalificaciones(
        resultado as (Partial<Anime> & { externalId: string })[]
      )
    }

    return resultado
  }
}

export interface ObtenerAnimesEnEmisionInput {
  page?: number
  perPage?: number
}

export class ObtenerAnimesEnEmision implements IUseCase<
  ObtenerAnimesEnEmisionInput | number,
  Partial<Anime>[]
> {
  constructor(
    private readonly animeService: IAnimeExternalService,
    private readonly animeRepo: IAnimeRepository
  ) {}

  async execute(inputOrPage: ObtenerAnimesEnEmisionInput | number = 1, perPage = 22) {
    let p = 1
    let pp = 22

    if (typeof inputOrPage === 'object' && inputOrPage !== null) {
      p = inputOrPage.page ?? 1
      pp = inputOrPage.perPage ?? 22
    } else {
      p = typeof inputOrPage === 'number' ? inputOrPage : 1
      pp = perPage
    }

    const resultado = await this.animeService.obtenerEnEmision(p, pp)

    if (resultado && resultado.length > 0) {
      await this.animeRepo.enriquecerConCalificaciones(
        resultado as (Partial<Anime> & { externalId: string })[]
      )
    }

    return resultado
  }
}

export class LimpiarSinopsisAnimes {
  constructor(
    private readonly animeRepo: IAnimeRepository,
    private readonly animeCache: ICache<string, unknown>
  ) {}

  async execute() {
    const animesIds = await this.animeRepo.limpiarSinopsisTodas()

    for (const externalId of animesIds) {
      if (externalId) {
        this.animeCache.delete(`detalle_exec_${externalId}`)
      }
    }

    return {
      message: `Sinopsis limpiadas exitosamente. ${animesIds.length} animes actualizados. Caché en memoria invalidado.`,
    }
  }
}
