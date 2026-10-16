import { IAnimeRepository, AnimeFilters } from '../../../domain/repositories/IAnimeRepository'
import { IAnimeExternalService } from '../../interfaces/IAnimeExternalService'

export class BuscarAnimes {
  constructor(
    private readonly animeRepo: IAnimeRepository,
    private readonly animeService: IAnimeExternalService
  ) {}

  async execute(filters: AnimeFilters, page = 1, limit = 20) {
    if (filters.busqueda) {
      // Buscar en ambas fuentes y combinar
      const limitPorTipo = Math.ceil(limit / 2)
      const [resAnimes, resMangas] = await Promise.all([
        this.animeService.buscarAnimes(filters.busqueda, page, limitPorTipo),
        this.animeService
          .buscarMangas(filters.busqueda, page, limitPorTipo)
          .catch(() => ({ mangas: [] })),
      ])

      const animesList = resAnimes.animes || []
      const mangasList = resMangas.mangas || []

      // Intercalar resultados para que no salgan todos los animes y luego los mangas
      const combinados = []
      const maxLength = Math.max(animesList.length, mangasList.length)
      for (let i = 0; i < maxLength; i++) {
        if (animesList[i]) combinados.push(animesList[i])
        if (mangasList[i]) combinados.push(mangasList[i])
      }

      if (combinados.length > 0) {
        const itemsValidos = combinados.filter(
          (item): item is typeof item & { externalId: string } =>
            typeof item.externalId === 'string'
        )
        if (itemsValidos.length > 0) {
          await this.animeRepo.enriquecerConCalificaciones(itemsValidos)
        }
      }

      return {
        animes: combinados,
        pageInfo: resAnimes.pageInfo, // aproxima usando pageInfo de anime
      }
    }

    const resultado = await this.animeRepo.findMany(filters, page, limit)
    if (resultado && resultado.length > 0) {
      const itemsValidos = resultado.filter(
        (item): item is typeof item & { externalId: string } => typeof item.externalId === 'string'
      )
      if (itemsValidos.length > 0) {
        await this.animeRepo.enriquecerConCalificaciones(itemsValidos)
      }
    }
    return resultado
  }
}
