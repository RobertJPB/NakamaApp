import { animeRepo, resenaRepo, listaRepo, rankingRepo } from '../repositories'
import { animeService, animeCache } from '../services'
import { BuscarAnimes } from '../../../application/usecases/anime/BuscarAnimes'
import { ObtenerDetalleAnime } from '../../../application/usecases/anime/ObtenerDetalleAnime'
import { ObtenerRanking } from '../../../application/usecases/ranking/ObtenerRanking'
import {
  ObtenerAnimesPopulares,
  ObtenerAnimesEnEmision,
  LimpiarSinopsisAnimes,
} from '../../../application/usecases/anime/AnimeCatalogUseCases'
import { ObtenerRecomendaciones } from '../../../application/usecases/anime/ObtenerRecomendaciones'

export const buscarAnimes = new BuscarAnimes(animeRepo, animeService)
export const obtenerDetalleAnime = new ObtenerDetalleAnime(
  animeRepo,
  animeService,
  resenaRepo,
  listaRepo,
  animeCache
)
export const obtenerRanking = new ObtenerRanking(animeRepo, rankingRepo)
export const obtenerAnimesPopulares = new ObtenerAnimesPopulares(animeService, animeRepo)
export const obtenerAnimesEnEmision = new ObtenerAnimesEnEmision(animeService, animeRepo)
export const limpiarSinopsisAnimes = new LimpiarSinopsisAnimes(animeRepo, animeCache)
export const obtenerRecomendaciones = new ObtenerRecomendaciones(resenaRepo, animeService)

export const animeModule = {
  buscarAnimes,
  obtenerDetalleAnime,
  obtenerRanking,
  obtenerAnimesPopulares,
  obtenerAnimesEnEmision,
  limpiarSinopsisAnimes,
  obtenerRecomendaciones,
  animeCache,
  animeService,
}
