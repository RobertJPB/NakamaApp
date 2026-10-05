import fs from 'fs';
import path from 'path';

const basePath = path.join(process.cwd(), 'api/src/infrastructure/container');

if (!fs.existsSync(basePath)) {
  fs.mkdirSync(basePath, { recursive: true });
}

const repoContent = `
import { PrismaAnimeRepository } from '../repositories/PrismaAnimeRepository'
import { PrismaUsuarioRepository } from '../repositories/PrismaUsuarioRepository'
import { PrismaResenaRepository } from '../repositories/PrismaResenaRepository'
import { PrismaListaRepository } from '../repositories/PrismaListaRepository'
import { PrismaListaMangaRepository } from '../repositories/PrismaListaMangaRepository'
import { PrismaComunidadRepository } from '../repositories/PrismaComunidadRepository'
import { PrismaColeccionRepository } from '../repositories/PrismaColeccionRepository'
import { PrismaFeedRepository } from '../repositories/PrismaFeedRepository'
import { PrismaNotificacionRepository } from '../repositories/PrismaNotificacionRepository'
import { PrismaBibliotecaRepository } from '../repositories/PrismaBibliotecaRepository'
import { PrismaNoticiaRepository } from '../repositories/PrismaNoticiaRepository'
import { PrismaPlantillaRepository } from '../repositories/PrismaPlantillaRepository'
import { PrismaResenaPersonajeRepository } from '../repositories/PrismaResenaPersonajeRepository'
import { PrismaEstadisticasRepository } from '../repositories/PrismaEstadisticasRepository'
import { PrismaLogroRepository } from '../repositories/PrismaLogroRepository'
import { PrismaRecordatorioRepository } from '../repositories/PrismaRecordatorioRepository'
import { ReporteRepository } from '../repositories/ReporteRepository'
import { PrismaMerchandisingRepository } from '../repositories/PrismaMerchandisingRepository'
import { prisma } from '../database/prisma/client'

export const animeRepo = new PrismaAnimeRepository()
export const usuarioRepo = new PrismaUsuarioRepository()
export const resenaRepo = new PrismaResenaRepository()
export const listaRepo = new PrismaListaRepository()
export const listaMangaRepo = new PrismaListaMangaRepository()
export const comunidadRepo = new PrismaComunidadRepository()
export const coleccionRepo = new PrismaColeccionRepository()
export const feedRepo = new PrismaFeedRepository()
export const notificacionRepo = new PrismaNotificacionRepository()
export const bibliotecaRepo = new PrismaBibliotecaRepository()
export const noticiaRepo = new PrismaNoticiaRepository()
export const plantillaRepo = new PrismaPlantillaRepository()
export const resenaPersonajeRepo = new PrismaResenaPersonajeRepository()
export const estadisticasRepo = new PrismaEstadisticasRepository(prisma)
export const logroRepo = new PrismaLogroRepository(prisma)
export const recordatorioRepo = new PrismaRecordatorioRepository(prisma)
export const reporteRepo = new ReporteRepository(prisma)
export const merchandisingRepo = new PrismaMerchandisingRepository(prisma)
`;

const servicesContent = `
import { KitsuService } from '../external/kitsu/KitsuService'
import { EmailService } from '../../application/services/EmailService'
import { StripeService } from '../services/StripeService'
import { SupabaseAuthService } from '../auth/SupabaseAuthService'
import { RedisFeedCache } from '../cache/RedisFeedCache'
import { crearCacheConRespaldoRedis } from '../services/RedisCache'
import { RecordatorioController } from '../../presentation/controllers/RecordatorioController'
import { usuarioRepo } from './repositories'

export const feedCache = new RedisFeedCache()
export const animeCache = crearCacheConRespaldoRedis<string, any>(200, 60 * 60 * 1000)
export const animeService = new KitsuService()
export const recordatorioController = new RecordatorioController({} as any)
export const emailService = new EmailService()
export const stripeService = new StripeService(usuarioRepo)
export const supabaseAuthService = new SupabaseAuthService()
`;

const indexContent = `
import { prisma } from '../database/prisma/client'
import * as repos from './repositories'
import * as services from './services'

import { BuscarAnimes } from '../../application/usecases/anime/BuscarAnimes'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import { RegistrarUsuario } from '../../application/usecases/usuario/RegistrarUsuario'
import { ActualizarPerfil } from '../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../application/usecases/usuario/EliminarCuenta'
import { ToggleSeguir } from '../../application/usecases/usuario/ToggleSeguir'
import { BloquearUsuario } from '../../application/usecases/usuario/BloquearUsuario'
import { DesbloquearUsuario } from '../../application/usecases/usuario/DesbloquearUsuario'
import { ListarBloqueados } from '../../application/usecases/usuario/ListarBloqueados'
import { ComprobarBloqueo } from '../../application/usecases/usuario/ComprobarBloqueo'
import { ObtenerEstadisticasUsuario } from '../../application/usecases/usuario/ObtenerEstadisticasUsuario'
import {
  AgregarALista,
  EliminarDeLista,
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
} from '../../application/usecases/biblioteca/BibliotecaUseCasesPrisma'
import { CrearResena } from '../../application/usecases/resena/CrearResena'
import { EditarResena } from '../../application/usecases/resena/EditarResena'
import { EliminarResena } from '../../application/usecases/resena/EliminarResena'
import { ToggleLikeResena } from '../../application/usecases/resena/ToggleLikeResena'
import { ObtenerResenasRecientes } from '../../application/usecases/resena/ObtenerResenasRecientes'
import { BuscarResenas } from '../../application/usecases/resena/BuscarResenas'
import { ObtenerResenasPorAnime } from '../../application/usecases/resena/ObtenerResenasPorAnime'
import { ObtenerResenasPorUsuario } from '../../application/usecases/resena/ObtenerResenasPorUsuario'
import { CrearResenaPersonaje } from '../../application/usecases/resena/CrearResenaPersonaje'
import { ObtenerRanking } from '../../application/usecases/anime/ObtenerRanking'
import { ObtenerFeed } from '../../application/usecases/feed/ObtenerFeed'
import { CrearPublicacionFeed } from '../../application/usecases/feed/CrearPublicacionFeed'
import { EliminarPublicacionFeed } from '../../application/usecases/feed/EliminarPublicacionFeed'
import { EliminarFeedResena } from '../../application/usecases/feed/EliminarFeedResena'
import { ToggleLikePublicacion } from '../../application/usecases/feed/ToggleLikePublicacion'
import { ObtenerComentarios } from '../../application/usecases/feed/ObtenerComentarios'
import { CrearComentario } from '../../application/usecases/feed/CrearComentario'
import { EliminarComentario } from '../../application/usecases/feed/EliminarComentario'
import { ObtenerComentariosPaginados } from '../../application/usecases/feed/ObtenerComentariosPaginados'
import { BuscarColecciones } from '../../application/usecases/coleccion/BuscarColecciones'
import {
  ListarNotificaciones,
  MarcarTodasLeidas,
  MarcarLeida,
} from '../../application/usecases/notificacion/NotificacionUseCases'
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
} from '../../application/usecases/comunidad/ComunidadUseCases'
import { LogrosUseCases } from '../../application/usecases/logros/LogrosUseCases'
import { CrearReporte } from '../../application/usecases/reporte/CrearReporte'
import { ListarReportes } from '../../application/usecases/reporte/ListarReportes'
import { ResolverReporte } from '../../application/usecases/reporte/ResolverReporte'

export const container = {
  animeCache: services.animeCache,
  checkHealth: async () => { await prisma.$queryRaw\`SELECT 1\` },
  
  // Repositorios expuestos
  listaMangaDataService: repos.listaMangaRepo,
  comunidadDataService: repos.comunidadRepo,
  coleccionDataService: repos.coleccionRepo,
  animeDataService: repos.animeRepo,
  noticiaDataService: repos.noticiaRepo,
  plantillaDataService: repos.plantillaRepo,
  usuarioDataService: repos.usuarioRepo,
  estadisticasDataService: repos.estadisticasRepo,
  resenaDataService: repos.resenaRepo,
  recordatorioDataService: repos.recordatorioRepo,
  reporteDataService: repos.reporteRepo,
  merchandisingDataService: repos.merchandisingRepo,
  notificacionDataService: repos.notificacionRepo,

  // Servicios
  animeService: services.animeService,
  emailService: services.emailService,
  recordatorioController: services.recordatorioController,

  // Anime
  buscarAnimes: new BuscarAnimes(repos.animeRepo, services.animeService),
  obtenerDetalleAnime: new ObtenerDetalleAnime(
    repos.animeRepo,
    services.animeService,
    repos.resenaRepo,
    repos.listaRepo,
    services.animeCache
  ),

  // Usuario
  registrarUsuario: new RegistrarUsuario(repos.usuarioRepo),
  actualizarPerfil: new ActualizarPerfil(repos.usuarioRepo),
  eliminarCuenta: new EliminarCuenta(repos.usuarioRepo, services.stripeService, services.supabaseAuthService),
  toggleSeguir: new ToggleSeguir(repos.usuarioRepo),
  bloquearUsuario: new BloquearUsuario(repos.usuarioRepo),
  desbloquearUsuario: new DesbloquearUsuario(repos.usuarioRepo),
  listarBloqueados: new ListarBloqueados(repos.usuarioRepo),
  comprobarBloqueo: new ComprobarBloqueo(repos.usuarioRepo),
  obtenerEstadisticasUsuario: new ObtenerEstadisticasUsuario(repos.estadisticasRepo, repos.usuarioRepo),

  // Biblioteca
  agregarALista: new AgregarALista(repos.listaRepo, new LogrosUseCases(repos.logroRepo)),
  eliminarDeLista: new EliminarDeLista(repos.listaRepo),
  obtenerListaBiblioteca: new ObtenerListaBiblioteca(repos.bibliotecaRepo),
  obtenerColumnasBiblioteca: new ObtenerColumnasBiblioteca(repos.bibliotecaRepo),
  guardarColumnaBiblioteca: new GuardarColumnaBiblioteca(repos.bibliotecaRepo),
  quitarColumnaGuardada: new QuitarColumnaGuardada(repos.bibliotecaRepo),
  generarInviteColumna: new GenerarInviteColumna(repos.bibliotecaRepo),
  aceptarInviteColumna: new AceptarInviteColumna(repos.bibliotecaRepo),
  crearColumnaBiblioteca: new CrearColumnaBiblioteca(repos.bibliotecaRepo),
  actualizarColumnaBiblioteca: new ActualizarColumnaBiblioteca(repos.bibliotecaRepo),
  eliminarColumnaBiblioteca: new EliminarColumnaBiblioteca(repos.bibliotecaRepo),
  verificarColaborador: new VerificarColaborador(repos.bibliotecaRepo),
  toggleFavoritoBiblioteca: new ToggleFavoritoBiblioteca(repos.bibliotecaRepo),

  // Reseñas
  crearResena: new CrearResena(repos.resenaRepo, services.feedCache, services.animeCache, new LogrosUseCases(repos.logroRepo)),
  editarResena: new EditarResena(repos.resenaRepo),
  eliminarResena: new EliminarResena(repos.resenaRepo),
  toggleLikeResena: new ToggleLikeResena(repos.resenaRepo),
  obtenerResenasRecientes: new ObtenerResenasRecientes(repos.resenaRepo),
  buscarResenas: new BuscarResenas(repos.resenaRepo),
  obtenerResenasPorAnime: new ObtenerResenasPorAnime(repos.resenaRepo),
  obtenerResenasPorUsuario: new ObtenerResenasPorUsuario(repos.resenaRepo),
  crearResenaPersonaje: new CrearResenaPersonaje(repos.resenaRepo),

  // Ranking
  obtenerRanking: new ObtenerRanking(repos.animeRepo),
  
  // Feed general
  obtenerFeed: new ObtenerFeed(repos.usuarioRepo, repos.resenaRepo, services.feedCache),
  crearPublicacionFeed: new CrearPublicacionFeed(repos.feedRepo, services.feedCache),
  eliminarPublicacionFeed: new EliminarPublicacionFeed(repos.feedRepo),
  eliminarFeedResena: new EliminarFeedResena(repos.feedRepo),
  toggleLikePublicacion: new ToggleLikePublicacion(repos.feedRepo),
  obtenerComentarios: new ObtenerComentarios(repos.feedRepo),
  crearComentario: new CrearComentario(repos.feedRepo),
  eliminarComentario: new EliminarComentario(repos.feedRepo),
  obtenerComentariosPaginados: new ObtenerComentariosPaginados(repos.feedRepo),

  // Comunidad
  crearComunidad: new CrearComunidad(repos.comunidadRepo),
  editarComunidad: new EditarComunidad(repos.comunidadRepo),
  eliminarComunidad: new EliminarComunidad(repos.comunidadRepo),
  unirseComunidad: new UnirseComunidad(repos.comunidadRepo),
  salirComunidad: new SalirComunidad(repos.comunidadRepo),
  buscarComunidades: new BuscarComunidades(repos.comunidadRepo),
  listarPublicacionesComunidadDirecto: new ListarPublicacionesComunidadDirecto(
    repos.comunidadRepo,
    repos.usuarioRepo
  ),
  crearPublicacionComunidad: new CrearPublicacionComunidad(repos.comunidadRepo),
  eliminarPublicacionComunidad: new EliminarPublicacionComunidad(repos.comunidadRepo),
  editarPublicacionComunidad: new EditarPublicacionComunidad(repos.comunidadRepo),
  votarEncuestaComunidad: new VotarEncuestaComunidad(repos.comunidadRepo),
  listarMiembrosComunidad: new ListarMiembrosComunidad(repos.comunidadRepo),
  expulsarMiembro: new ExpulsarMiembro(repos.comunidadRepo),
  cambiarRolMiembro: new CambiarRolMiembro(repos.comunidadRepo),
  comentarPublicacionComunidad: new ComentarPublicacionComunidad(repos.comunidadRepo),
  listarSolicitudes: new ListarSolicitudes(repos.comunidadRepo),
  responderSolicitud: new ResponderSolicitud(repos.comunidadRepo),

  // Colecciones
  buscarColecciones: new BuscarColecciones(repos.coleccionRepo),

  // Notificaciones
  listarNotificaciones: new ListarNotificaciones(repos.notificacionRepo),
  marcarTodasLeidas: new MarcarTodasLeidas(repos.notificacionRepo),
  marcarLeida: new MarcarLeida(repos.notificacionRepo),

  // Logros
  logrosUseCases: new LogrosUseCases(repos.logroRepo),

  // Reportes
  crearReporte: new CrearReporte(repos.reporteRepo),
  listarReportes: new ListarReportes(repos.reporteRepo),
  resolverReporte: new ResolverReporte(repos.reporteRepo, repos.usuarioRepo),
}
`;

fs.writeFileSync(path.join(basePath, 'repositories.ts'), repoContent);
fs.writeFileSync(path.join(basePath, 'services.ts'), servicesContent);
fs.writeFileSync(path.join(basePath, 'index.ts'), indexContent);

// And we overwrite the old container.ts to just re-export from the new folder so that we don't break existing routes.
const oldContainerPath = path.join(process.cwd(), 'api/src/infrastructure/container.ts');
fs.writeFileSync(oldContainerPath, "export { container } from './container/index'");

console.log('Container split done.');
