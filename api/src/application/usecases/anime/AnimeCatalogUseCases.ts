import { IAnimeRepository } from '../../../domain/repositories/IAnimeRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'
import { ICache } from '../../../domain/cache/ICache'
import { Anime } from '../../../domain/entities/Anime'

export class ObtenerAnimesPopulares {
  constructor(
    private readonly animeService: IAnimeExternalService,
    private readonly animeRepo: IAnimeRepository
  ) {}

  async execute(
    page = 1,
    perPage = 22,
    genero?: string,
    anio?: number,
    tipo?: string,
    demografia?: string,
    temporada?: string
  ) {
    const resultado = await this.animeService.obtenerPopulares(
      page,
      perPage,
      genero,
      anio,
      tipo,
      demografia,
      temporada
    )

    if (resultado && resultado.length > 0) {
      await this.animeRepo.enriquecerConCalificaciones(
        resultado as (Partial<Anime> & { externalId: string })[]
      )
    }

    return resultado
  }
}

export class ObtenerAnimesEnEmision {
  constructor(
    private readonly animeService: IAnimeExternalService,
    private readonly animeRepo: IAnimeRepository
  ) {}

  async execute(page = 1, perPage = 22) {
    const resultado = await this.animeService.obtenerEnEmision(page, perPage)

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
    private readonly animeCache: ICache<string, any>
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
