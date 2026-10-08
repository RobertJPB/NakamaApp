import { IAnimeExternalService } from '../../../application/interfaces/IAnimeExternalService'
import { KitsuApiClient } from './KitsuApiClient'
import { KitsuMangaFetcher } from './KitsuMangaFetcher'
import { KitsuCharactersFetcher } from './KitsuCharactersFetcher'
import { KitsuAnimeFetcher } from './KitsuAnimeFetcher'
import { KitsuAnimeDiscoverFetcher } from './KitsuAnimeDiscoverFetcher'

export class KitsuService implements IAnimeExternalService {
  private apiClient = new KitsuApiClient()
  private mangaFetcher = new KitsuMangaFetcher()
  private charactersFetcher = new KitsuCharactersFetcher()
  private animeFetcher = new KitsuAnimeFetcher(this.apiClient, this.mangaFetcher)
  private animeDiscoverFetcher = new KitsuAnimeDiscoverFetcher(this.animeFetcher)

  async buscarAnimes(busqueda: string, pagina = 1, perPage = 20) {
    return this.animeFetcher.buscarAnimes(busqueda, pagina, perPage)
  }

  async obtenerDetalle(externalId: string): Promise<{
    anime: Partial<import('../../../domain/entities/Anime').Anime>
    generos?: string[]
    personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
  }> {
    return this.animeFetcher.obtenerDetalle(externalId)
  }

  async buscarMangas(busqueda: string, pagina = 1, perPage = 20) {
    return this.mangaFetcher.buscarMangas(busqueda, pagina, perPage)
  }

  async obtenerDetalleManga(externalId: string): Promise<{
    anime: Partial<import('../../../domain/entities/Anime').Anime>
    generos?: string[]
    personajes: import('../../../application/types/KitsuTypes').PersonajeAnimeType[]
  }> {
    return this.mangaFetcher.obtenerDetalleManga(externalId)
  }

  async obtenerPopulares(
    pagina = 1,
    perPage = 18,
    genre?: string,
    seasonYear?: number,
    tipo?: string,
    demografia?: string,
    temporada?: string
  ) {
    return this.animeDiscoverFetcher.obtenerPopulares(
      pagina,
      perPage,
      genre,
      seasonYear,
      tipo,
      demografia,
      temporada
    )
  }

  async obtenerEnEmision(pagina = 1, perPage = 20) {
    return this.animeDiscoverFetcher.obtenerEnEmision(pagina, perPage)
  }

  async buscarPersonajes(busqueda: string) {
    return this.charactersFetcher.buscarPersonajes(busqueda)
  }
}
