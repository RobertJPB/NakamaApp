// Application layer — use-case wiring
// This is the DI composition root. It imports repos & services and assembles use cases.
// Each logical domain is clearly separated with comments.

import { prisma } from '../database/prisma/client'
import * as repos from './repositories'
import * as services from './services'

import { BuscarAnimes } from '../../application/usecases/anime/BuscarAnimes'
import { ObtenerDetalleAnime } from '../../application/usecases/anime/ObtenerDetalleAnime'
import { ObtenerRanking } from '../../application/usecases/ranking/ObtenerRanking'

import { RegistrarUsuario } from '../../application/usecases/usuario/RegistrarUsuario'
import { ActualizarPerfil } from '../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../application/usecases/usuario/EliminarCuenta'
import { ToggleSeguir } from '../../application/usecases/usuario/ToggleSeguir'
import {
  BloquearUsuario,
  DesbloquearUsuario,
  ListarBloqueados,
  ComprobarBloqueo,
} from '../../application/usecases/usuario/Bloqueos'
import { ObtenerEstadisticasUsuario } from '../../application/usecases/usuario/ObtenerEstadisticasUsuario'

import { AgregarALista } from '../../application/usecases/biblioteca/AgregarALista'
import { EliminarDeLista } from '../../application/usecases/biblioteca/EliminarDeLista'
// BibliotecaUseCases pass-throughs removed — controller now uses IBibliotecaRepository directly

import { CrearResena } from '../../application/usecases/resena/CrearResena'
import { EditarResena } from '../../application/usecases/resena/EditarResena'
import { EliminarResena } from '../../application/usecases/resena/EliminarResena'
import { ToggleLikeResena } from '../../application/usecases/resena/ToggleLikeResena'
import {
  ObtenerResenasRecientes,
  BuscarResenas,
  ObtenerResenasPorAnime,
  ObtenerResenasPorUsuario,
} from '../../application/usecases/resena/ResenaUseCases'
import { CrearResenaPersonaje } from '../../application/usecases/contenido/CrearResenaPersonaje'

import { ObtenerFeed } from '../../application/usecases/feed/ObtenerFeed'
import {
  CrearPublicacionFeed,
  EliminarPublicacionFeed,
  EliminarFeedResena,
  ToggleLikePublicacion,
  ObtenerComentarios,
  CrearComentario,
  EliminarComentario,
  ObtenerComentariosPaginados,
} from '../../application/usecases/feed/FeedUseCases'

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
  checkHealth: async () => { await prisma.$queryRaw`SELECT 1` },

  // ── Repositorios expuestos directamente ─────────────────────────────────────
  listaMangaDataService:    repos.listaMangaRepo,
  comunidadDataService:     repos.comunidadRepo,
  coleccionDataService:     repos.coleccionRepo,
  animeDataService:         repos.animeRepo,
  noticiaDataService:       repos.noticiaRepo,
  plantillaDataService:     repos.plantillaRepo,
  usuarioDataService:       repos.usuarioRepo,
  estadisticasDataService:  repos.estadisticasRepo,
  resenaDataService:        repos.resenaRepo,
  recordatorioDataService:  repos.recordatorioRepo,
  reporteDataService:       repos.reporteRepo,
  merchandisingDataService: repos.merchandisingRepo,
  notificacionDataService:  repos.notificacionRepo,
  bibliotecaRepo:           repos.bibliotecaRepo,

  // ── Servicios ────────────────────────────────────────────────────────────────
  animeService:          services.animeService,
  emailService:          services.emailService,
  recordatorioController: services.recordatorioController,

  // ── Anime ────────────────────────────────────────────────────────────────────
  buscarAnimes: new BuscarAnimes(repos.animeRepo, services.animeService),
  obtenerDetalleAnime: new ObtenerDetalleAnime(
    repos.animeRepo,
    services.animeService,
    repos.resenaRepo,
    repos.listaRepo,
    services.animeCache
  ),
  obtenerRanking: new ObtenerRanking(repos.animeRepo),

  // ── Usuario ──────────────────────────────────────────────────────────────────
  registrarUsuario:            new RegistrarUsuario(repos.usuarioRepo),
  actualizarPerfil:            new ActualizarPerfil(repos.usuarioRepo),
  eliminarCuenta:              new EliminarCuenta(repos.usuarioRepo, services.stripeService, services.supabaseAuthService),
  toggleSeguir:                new ToggleSeguir(repos.usuarioRepo),
  bloquearUsuario:             new BloquearUsuario(repos.usuarioRepo),
  desbloquearUsuario:          new DesbloquearUsuario(repos.usuarioRepo),
  listarBloqueados:            new ListarBloqueados(repos.usuarioRepo),
  comprobarBloqueo:            new ComprobarBloqueo(repos.usuarioRepo),
  obtenerEstadisticasUsuario:  new ObtenerEstadisticasUsuario(repos.estadisticasRepo, repos.usuarioRepo),

  // ── Biblioteca ───────────────────────────────────────────────────────────────
  // Pass-through use-cases replaced by direct repo access in controller
  agregarALista:   new AgregarALista(repos.listaRepo, new LogrosUseCases(repos.logroRepo)),
  eliminarDeLista: new EliminarDeLista(repos.listaRepo),

  // ── Reseñas ──────────────────────────────────────────────────────────────────
  crearResena:              new CrearResena(repos.resenaRepo, services.feedCache, services.animeCache, new LogrosUseCases(repos.logroRepo)),
  editarResena:             new EditarResena(repos.resenaRepo),
  eliminarResena:           new EliminarResena(repos.resenaRepo),
  toggleLikeResena:         new ToggleLikeResena(repos.resenaRepo),
  obtenerResenasRecientes:  new ObtenerResenasRecientes(repos.resenaRepo),
  buscarResenas:            new BuscarResenas(repos.resenaRepo),
  obtenerResenasPorAnime:   new ObtenerResenasPorAnime(repos.resenaRepo),
  obtenerResenasPorUsuario: new ObtenerResenasPorUsuario(repos.resenaRepo),
  crearResenaPersonaje:     new CrearResenaPersonaje(repos.resenaPersonajeRepo),

  // ── Feed ─────────────────────────────────────────────────────────────────────
  obtenerFeed:                 new ObtenerFeed(repos.usuarioRepo, repos.resenaRepo, services.feedCache),
  crearPublicacionFeed:        new CrearPublicacionFeed(repos.feedRepo, services.feedCache),
  eliminarPublicacionFeed:     new EliminarPublicacionFeed(repos.feedRepo),
  eliminarFeedResena:          new EliminarFeedResena(repos.feedRepo),
  toggleLikePublicacion:       new ToggleLikePublicacion(repos.feedRepo),
  obtenerComentarios:          new ObtenerComentarios(repos.feedRepo),
  crearComentario:             new CrearComentario(repos.feedRepo),
  eliminarComentario:          new EliminarComentario(repos.feedRepo),
  obtenerComentariosPaginados: new ObtenerComentariosPaginados(repos.feedRepo),

  // ── Comunidad ────────────────────────────────────────────────────────────────
  crearComunidad:                     new CrearComunidad(repos.comunidadRepo),
  editarComunidad:                    new EditarComunidad(repos.comunidadRepo),
  eliminarComunidad:                  new EliminarComunidad(repos.comunidadRepo),
  unirseComunidad:                    new UnirseComunidad(repos.comunidadRepo),
  salirComunidad:                     new SalirComunidad(repos.comunidadRepo),
  buscarComunidades:                  new BuscarComunidades(repos.comunidadRepo),
  listarPublicacionesComunidadDirecto: new ListarPublicacionesComunidadDirecto(repos.comunidadRepo, repos.usuarioRepo),
  crearPublicacionComunidad:          new CrearPublicacionComunidad(repos.comunidadRepo),
  eliminarPublicacionComunidad:       new EliminarPublicacionComunidad(repos.comunidadRepo),
  editarPublicacionComunidad:         new EditarPublicacionComunidad(repos.comunidadRepo),
  votarEncuestaComunidad:             new VotarEncuestaComunidad(repos.comunidadRepo),
  listarMiembrosComunidad:            new ListarMiembrosComunidad(repos.comunidadRepo),
  expulsarMiembro:                    new ExpulsarMiembro(repos.comunidadRepo),
  cambiarRolMiembro:                  new CambiarRolMiembro(repos.comunidadRepo),
  comentarPublicacionComunidad:       new ComentarPublicacionComunidad(repos.comunidadRepo),
  listarSolicitudes:                  new ListarSolicitudes(repos.comunidadRepo),
  responderSolicitud:                 new ResponderSolicitud(repos.comunidadRepo),

  // ── Colecciones ──────────────────────────────────────────────────────────────
  buscarColecciones: new BuscarColecciones(repos.coleccionRepo),

  // ── Notificaciones ───────────────────────────────────────────────────────────
  listarNotificaciones: new ListarNotificaciones(repos.notificacionRepo),
  marcarTodasLeidas:    new MarcarTodasLeidas(repos.notificacionRepo),
  marcarLeida:          new MarcarLeida(repos.notificacionRepo),

  // ── Logros ───────────────────────────────────────────────────────────────────
  logrosUseCases: new LogrosUseCases(repos.logroRepo),

  // ── Reportes ─────────────────────────────────────────────────────────────────
  crearReporte:    new CrearReporte(repos.reporteRepo),
  listarReportes:  new ListarReportes(repos.reporteRepo),
  resolverReporte: new ResolverReporte(repos.reporteRepo, repos.usuarioRepo),
}
