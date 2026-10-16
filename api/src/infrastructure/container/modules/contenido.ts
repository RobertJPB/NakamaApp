import {
  noticiaRepo,
  plantillaRepo,
  recordatorioRepo,
  merchandisingRepo,
  coleccionRepo,
} from '../repositories'

import {
  ObtenerNoticiasRecientes,
  ObtenerNoticiasPopulares,
} from '../../../application/usecases/noticias/NoticiasUseCases'

import {
  ListarPlantillas,
  CrearPlantilla,
  EliminarPlantilla,
} from '../../../application/usecases/plantilla/PlantillaUseCases'

import {
  ObtenerRecordatoriosUsuario,
  ToggleRecordatorio,
} from '../../../application/usecases/recordatorio/RecordatorioUseCases'

import {
  BuscarMerchandisingExterno,
  ListarMerchandisingTienda,
  ObtenerMangasPorAnime,
  ObtenerTendenciasMerchandising,
  AdminListarMerch,
  AdminCrearMerch,
  AdminActualizarMerch,
  AdminEliminarMerch,
} from '../../../application/usecases/merchandising/MerchandisingUseCases'

import { BuscarColecciones } from '../../../application/usecases/coleccion/BuscarColecciones'
import {
  ObtenerColeccionesEditoriales,
  ObtenerColeccionesPorUsuario,
  ObtenerDetalleColeccion,
  CrearColeccion,
  EditarColeccion,
  EliminarColeccion,
  AgregarAnimeColeccion,
  QuitarAnimeColeccion,
} from '../../../application/usecases/coleccion/ColeccionUseCases'

// Noticias
export const obtenerNoticiasRecientes = new ObtenerNoticiasRecientes(noticiaRepo)
export const obtenerNoticiasPopulares = new ObtenerNoticiasPopulares(noticiaRepo)

// Plantillas
export const listarPlantillas = new ListarPlantillas(plantillaRepo)
export const crearPlantilla = new CrearPlantilla(plantillaRepo)
export const eliminarPlantilla = new EliminarPlantilla(plantillaRepo)

import { MerchandisingScraperService } from '../../../application/services/merchandising/MerchandisingScraperService'
import { MangaVolumesProvider } from '../../../application/services/merchandising/providers/MangaVolumesProvider'
import { appLogger } from '../../logging/PinoLoggerAdapter'

// Recordatorios
export const obtenerRecordatoriosUsuario = new ObtenerRecordatoriosUsuario(recordatorioRepo)
export const toggleRecordatorio = new ToggleRecordatorio(recordatorioRepo)

// Merchandising
const merchandisingScraperService = new MerchandisingScraperService(undefined, appLogger)
const mangaVolumesProvider = new MangaVolumesProvider(appLogger)

export const buscarMerchandisingExterno = new BuscarMerchandisingExterno(
  merchandisingScraperService
)
export const listarMerchandisingTienda = new ListarMerchandisingTienda(
  merchandisingRepo,
  mangaVolumesProvider
)
export const obtenerMangasPorAnime = new ObtenerMangasPorAnime(
  merchandisingRepo,
  mangaVolumesProvider
)
export const obtenerTendenciasMerchandising = new ObtenerTendenciasMerchandising(merchandisingRepo)
export const adminListarMerch = new AdminListarMerch(merchandisingRepo)
export const adminCrearMerch = new AdminCrearMerch(merchandisingRepo)
export const adminActualizarMerch = new AdminActualizarMerch(merchandisingRepo)
export const adminEliminarMerch = new AdminEliminarMerch(merchandisingRepo)

// Colecciones
export const buscarColecciones = new BuscarColecciones(coleccionRepo)
export const obtenerColeccionesEditoriales = new ObtenerColeccionesEditoriales(coleccionRepo)
export const obtenerColeccionesPorUsuario = new ObtenerColeccionesPorUsuario(coleccionRepo)
export const obtenerDetalleColeccion = new ObtenerDetalleColeccion(coleccionRepo)
export const crearColeccion = new CrearColeccion(coleccionRepo)
export const editarColeccion = new EditarColeccion(coleccionRepo)
export const eliminarColeccion = new EliminarColeccion(coleccionRepo)
export const agregarAnimeColeccion = new AgregarAnimeColeccion(coleccionRepo)
export const quitarAnimeColeccion = new QuitarAnimeColeccion(coleccionRepo)

export const contenidoModule = {
  obtenerNoticiasRecientes,
  obtenerNoticiasPopulares,
  listarPlantillas,
  crearPlantilla,
  eliminarPlantilla,
  obtenerRecordatoriosUsuario,
  toggleRecordatorio,
  buscarMerchandisingExterno,
  listarMerchandisingTienda,
  obtenerMangasPorAnime,
  obtenerTendenciasMerchandising,
  adminListarMerch,
  adminCrearMerch,
  adminActualizarMerch,
  adminEliminarMerch,
  buscarColecciones,
  obtenerColeccionesEditoriales,
  obtenerColeccionesPorUsuario,
  obtenerDetalleColeccion,
  crearColeccion,
  editarColeccion,
  eliminarColeccion,
  agregarAnimeColeccion,
  quitarAnimeColeccion,
}
