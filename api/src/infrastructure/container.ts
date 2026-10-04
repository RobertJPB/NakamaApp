// Repositorios (implementaciones concretas — Infrastructure)
import { PrismaAnimeRepository } from './repositories/PrismaAnimeRepository'
import { PrismaUsuarioRepository } from './repositories/PrismaUsuarioRepository'
import { PrismaResenaRepository } from './repositories/PrismaResenaRepository'
import { PrismaListaRepository } from './repositories/PrismaListaRepository'
import { PrismaListaMangaRepository } from './repositories/PrismaListaMangaRepository'
import { PrismaComunidadRepository } from './repositories/PrismaComunidadRepository'
import { PrismaColeccionRepository } from './repositories/PrismaColeccionRepository'
import { PrismaFeedRepository } from './repositories/PrismaFeedRepository'
import { PrismaNotificacionRepository } from './repositories/PrismaNotificacionRepository'
import { PrismaBibliotecaRepository } from './repositories/PrismaBibliotecaRepository'
import { PrismaNoticiaRepository } from './repositories/PrismaNoticiaRepository'
import { PrismaPlantillaRepository } from './repositories/PrismaPlantillaRepository'
import { PrismaResenaPersonajeRepository } from './repositories/PrismaResenaPersonajeRepository'
import { PrismaEstadisticasRepository } from './repositories/PrismaEstadisticasRepository'
import { PrismaLogroRepository } from './repositories/PrismaLogroRepository'
import { RedisFeedCache } from './cache/RedisFeedCache'
import { crearCacheConRespaldoRedis } from './services/RedisCache'
import { PrismaRecordatorioRepository } from './repositories/PrismaRecordatorioRepository'
import { ReporteRepository } from './repositories/ReporteRepository'
import { PrismaMerchandisingRepository } from './repositories/PrismaMerchandisingRepository'

// Servicios
import { KitsuService } from './external/kitsu/KitsuService'
import { EmailService } from '../application/services/EmailService'
import { StripeService } from '../application/services/pagos/StripeService'
import { SupabaseAuthService } from './auth/SupabaseAuthService'
import { prisma } from './database/prisma/client'

// Casos de uso (Application)
import { ObtenerEstadisticasUsuario } from '../application/usecases/usuario/ObtenerEstadisticasUsuario'
import { BuscarAnimes } from '../application/usecases/anime/BuscarAnimes'
import { ObtenerDetalleAnime } from '../application/usecases/anime/ObtenerDetalleAnime'
import { RegistrarUsuario } from '../application/usecases/usuario/RegistrarUsuario'
import { ActualizarPerfil } from '../application/usecases/usuario/ActualizarPerfil'
import { ToggleSeguir } from '../application/usecases/usuario/ToggleSeguir'
import {
  BloquearUsuario,
  DesbloquearUsuario,
  ListarBloqueados,
  ComprobarBloqueo,
} from '../application/usecases/usuario/Bloqueos'
import { EliminarCuenta } from '../application/usecases/usuario/EliminarCuenta'
import { AgregarALista } from '../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../application/usecases/biblioteca/EliminarDeLista'
import {
  ObtenerListaBiblioteca,
  ObtenerColumnasBiblioteca,
  GuardarColumnaBiblioteca,
  QuitarColumnaGuardada,
  GenerarInviteColumna,
  AceptarInviteColumna,
  CrearColumnaBiblioteca,
  ActualizarColumnaBiblioteca,
  EliminarColumnaBiblioteca,
  VerificarColaborador,
  ToggleFavoritoBiblioteca,
} from '../application/usecases/biblioteca/BibliotecaUseCasesPrisma'
import { CrearResena } from '../application/usecases/resena/CrearResena'
import { EditarResena } from '../application/usecases/resena/EditarResena'
import { EliminarResena } from '../application/usecases/resena/EliminarResena'
import { ToggleLikeResena } from '../application/usecases/resena/ToggleLikeResena'
import {
  ObtenerResenasRecientes,
  BuscarResenas,
  ObtenerResenasPorAnime,
  ObtenerResenasPorUsuario,
} from '../application/usecases/resena/ResenaUseCasesPrisma'
import { CrearResenaPersonaje } from '../application/usecases/contenido/CrearResenaPersonaje'
import { ObtenerRanking } from '../application/usecases/ranking/ObtenerRanking'
import { ObtenerFeed } from '../application/usecases/feed/ObtenerFeed'
import {
  CrearPublicacionFeed,
  EliminarPublicacionFeed,
  EliminarFeedResena,
  ToggleLikePublicacion,
  ObtenerComentarios,
  CrearComentario,
  EliminarComentario,
  ObtenerComentariosPaginados,
} from '../application/usecases/feed/FeedUseCases'
import { BuscarColecciones } from '../application/usecases/coleccion/BuscarColecciones'
import {
  ListarNotificaciones,
  MarcarTodasLeidas,
  MarcarLeida,
} from '../application/usecases/notificacion/NotificacionUseCases'
import {
  CrearComunidad,
  EditarComunidad,
  EliminarComunidad,
  UnirseComunidad,
  SalirComunidad,
  BuscarComunidades,
  ListarPublicacionesComunidadDirecto,
  CrearPublicacionComunidad,
  EliminarPublicacionComunidad,
  EditarPublicacionComunidad,
  VotarEncuestaComunidad,
  ListarMiembrosComunidad,
  ExpulsarMiembro,
  CambiarRolMiembro,
  ComentarPublicacionComunidad,
  ListarSolicitudes,
  ResponderSolicitud,
} from '../application/usecases/comunidad/ComunidadUseCases'
import { LogrosUseCases } from '../application/usecases/logros/LogrosUseCases'
import { RecordatorioController } from '../presentation/controllers/RecordatorioController'
import { CrearReporte } from '../application/usecases/reporte/CrearReporte'
import { ListarReportes } from '../application/usecases/reporte/ListarReportes'
import { ResolverReporte } from '../application/usecases/reporte/ResolverReporte'

// Repositorios instanciados una sola vez (singleton)
const animeRepo = new PrismaAnimeRepository()
const usuarioRepo = new PrismaUsuarioRepository()
const resenaRepo = new PrismaResenaRepository()
const listaRepo = new PrismaListaRepository()
const listaMangaRepo = new PrismaListaMangaRepository()
const comunidadRepo = new PrismaComunidadRepository()
const coleccionRepo = new PrismaColeccionRepository()
const feedRepo = new PrismaFeedRepository()
const notificacionRepo = new PrismaNotificacionRepository()
const bibliotecaRepo = new PrismaBibliotecaRepository()
const noticiaRepo = new PrismaNoticiaRepository()
const plantillaRepo = new PrismaPlantillaRepository()
const resenaPersonajeRepo = new PrismaResenaPersonajeRepository()
const estadisticasRepo = new PrismaEstadisticasRepository(prisma)
const logroRepo = new PrismaLogroRepository(prisma)
const feedCache = new RedisFeedCache()
const animeCache = crearCacheConRespaldoRedis<string, any>(200, 60 * 60 * 1000)
const recordatorioRepo = new PrismaRecordatorioRepository(prisma)
const reporteRepo = new ReporteRepository(prisma)
const merchandisingRepo = new PrismaMerchandisingRepository(prisma)

// Servicios instanciados
const animeService = new KitsuService()
const recordatorioController = new RecordatorioController({} as any)
const emailService = new EmailService()
const stripeService = new StripeService(usuarioRepo)
const supabaseAuthService = new SupabaseAuthService()

// Casos de uso con dependencias inyectadas

export const container = {
  animeCache,
  checkHealth: async () => { await prisma.$queryRaw`SELECT 1` },
  // Repositorios expuestos (acceso directo desde controllers sin instanciar)
  listaMangaDataService: listaMangaRepo,
  comunidadDataService: comunidadRepo,
  coleccionDataService: coleccionRepo,
  animeDataService: animeRepo,
  noticiaDataService: noticiaRepo,
  plantillaDataService: plantillaRepo,
  usuarioDataService: usuarioRepo,
  estadisticasDataService: estadisticasRepo,
  resenaDataService: resenaRepo,
  recordatorioDataService: recordatorioRepo,
  reporteDataService: reporteRepo,
  merchandisingDataService: merchandisingRepo,
  notificacionDataService: notificacionRepo,

  // Servicios
  animeService,
  emailService,
  recordatorioController,

  // Anime
  buscarAnimes: new BuscarAnimes(animeRepo, animeService),
  obtenerDetalleAnime: new ObtenerDetalleAnime(
    animeRepo,
    animeService,
    resenaRepo,
    listaRepo,
    animeCache
  ),

  // Usuario
  registrarUsuario: new RegistrarUsuario(usuarioRepo),
  actualizarPerfil: new ActualizarPerfil(usuarioRepo),
  eliminarCuenta: new EliminarCuenta(usuarioRepo, stripeService, supabaseAuthService),
  toggleSeguir: new ToggleSeguir(usuarioRepo),
  bloquearUsuario: new BloquearUsuario(usuarioRepo),
  desbloquearUsuario: new DesbloquearUsuario(usuarioRepo),
  listarBloqueados: new ListarBloqueados(usuarioRepo),
  comprobarBloqueo: new ComprobarBloqueo(usuarioRepo),
  obtenerEstadisticasUsuario: new ObtenerEstadisticasUsuario(estadisticasRepo, usuarioRepo),

  // Biblioteca
  agregarALista: new AgregarALista(listaRepo, new LogrosUseCases(logroRepo)),
  eliminarDeLista: new EliminarDeLista(listaRepo),
  obtenerListaBiblioteca: new ObtenerListaBiblioteca(bibliotecaRepo),
  obtenerColumnasBiblioteca: new ObtenerColumnasBiblioteca(bibliotecaRepo),
  guardarColumnaBiblioteca: new GuardarColumnaBiblioteca(bibliotecaRepo),
  quitarColumnaGuardada: new QuitarColumnaGuardada(bibliotecaRepo),
  generarInviteColumna: new GenerarInviteColumna(bibliotecaRepo),
  aceptarInviteColumna: new AceptarInviteColumna(bibliotecaRepo),
  crearColumnaBiblioteca: new CrearColumnaBiblioteca(bibliotecaRepo),
  actualizarColumnaBiblioteca: new ActualizarColumnaBiblioteca(bibliotecaRepo),
  eliminarColumnaBiblioteca: new EliminarColumnaBiblioteca(bibliotecaRepo),
  verificarColaborador: new VerificarColaborador(bibliotecaRepo),
  toggleFavoritoBiblioteca: new ToggleFavoritoBiblioteca(bibliotecaRepo),

  // Reseñas
  crearResena: new CrearResena(resenaRepo, feedCache, animeCache, new LogrosUseCases(logroRepo)),
  editarResena: new EditarResena(resenaRepo),
  eliminarResena: new EliminarResena(resenaRepo),
  toggleLikeResena: new ToggleLikeResena(resenaRepo),
  obtenerResenasRecientes: new ObtenerResenasRecientes(resenaRepo),
  buscarResenas: new BuscarResenas(resenaRepo),
  obtenerResenasPorAnime: new ObtenerResenasPorAnime(resenaRepo),
  obtenerResenasPorUsuario: new ObtenerResenasPorUsuario(resenaRepo),
  crearResenaPersonaje: new CrearResenaPersonaje(resenaPersonajeRepo),

  // Ranking
  obtenerRanking: new ObtenerRanking(animeRepo),
  // Feed general
  obtenerFeed: new ObtenerFeed(usuarioRepo, resenaRepo, feedCache),
  crearPublicacionFeed: new CrearPublicacionFeed(feedRepo, feedCache),
  eliminarPublicacionFeed: new EliminarPublicacionFeed(feedRepo),
  eliminarFeedResena: new EliminarFeedResena(feedRepo),
  toggleLikePublicacion: new ToggleLikePublicacion(feedRepo),
  obtenerComentarios: new ObtenerComentarios(feedRepo),
  crearComentario: new CrearComentario(feedRepo),
  eliminarComentario: new EliminarComentario(feedRepo),
  obtenerComentariosPaginados: new ObtenerComentariosPaginados(feedRepo),

  // Comunidad
  crearComunidad: new CrearComunidad(comunidadRepo),
  editarComunidad: new EditarComunidad(comunidadRepo),
  eliminarComunidad: new EliminarComunidad(comunidadRepo),
  unirseComunidad: new UnirseComunidad(comunidadRepo),
  salirComunidad: new SalirComunidad(comunidadRepo),
  buscarComunidades: new BuscarComunidades(comunidadRepo),
  listarPublicacionesComunidadDirecto: new ListarPublicacionesComunidadDirecto(
    comunidadRepo,
    usuarioRepo
  ),
  crearPublicacionComunidad: new CrearPublicacionComunidad(comunidadRepo),
  eliminarPublicacionComunidad: new EliminarPublicacionComunidad(comunidadRepo),
  editarPublicacionComunidad: new EditarPublicacionComunidad(comunidadRepo),
  votarEncuestaComunidad: new VotarEncuestaComunidad(comunidadRepo),
  listarMiembrosComunidad: new ListarMiembrosComunidad(comunidadRepo),
  expulsarMiembro: new ExpulsarMiembro(comunidadRepo),
  cambiarRolMiembro: new CambiarRolMiembro(comunidadRepo),
  comentarPublicacionComunidad: new ComentarPublicacionComunidad(comunidadRepo),
  listarSolicitudes: new ListarSolicitudes(comunidadRepo),
  responderSolicitud: new ResponderSolicitud(comunidadRepo),

  // Colecciones
  buscarColecciones: new BuscarColecciones(coleccionRepo),

  // Notificaciones
  listarNotificaciones: new ListarNotificaciones(notificacionRepo),
  marcarTodasLeidas: new MarcarTodasLeidas(notificacionRepo),
  marcarLeida: new MarcarLeida(notificacionRepo),

  // Logros
  logrosUseCases: new LogrosUseCases(logroRepo),

  // Reportes
  crearReporte: new CrearReporte(reporteRepo),
  listarReportes: new ListarReportes(reporteRepo),
  resolverReporte: new ResolverReporte(reporteRepo, usuarioRepo),
}
