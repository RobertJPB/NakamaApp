import {
  comunidadRepo,
  usuarioRepo,
  feedRepo,
  resenaRepo,
  resenaPersonajeRepo,
  notificacionRepo,
  reporteRepo,
  animeRepo,
  eventBus,
} from '../repositories'
import { feedCache, animeCache } from '../services'
import { logrosUseCases, evaluadorLogros } from './logros'
import { obtenerDetalleAnime } from './anime'
import { ResenaCreadaHandler } from '../../events/handlers/ResenaCreadaHandler'
import { ResenaCreadaEvent } from '../../../domain/events/DomainEvents'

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
  ListarComunidades,
  ObtenerDetalleComunidad,
  ObtenerEstadoMembresia,
} from '../../../application/usecases/comunidad/ComunidadUseCases'

import { ObtenerFeed } from '../../../application/usecases/feed/ObtenerFeed'
import {
  CrearPublicacionFeed,
  EliminarPublicacionFeed,
  EliminarFeedResena,
  ToggleLikePublicacion,
  ObtenerComentarios,
  CrearComentario,
  EliminarComentario,
  ToggleLikeComentario,
  ObtenerComentariosPaginados,
} from '../../../application/usecases/feed/FeedUseCases'

import { CrearResena } from '../../../application/usecases/resena/CrearResena'
import { EditarResena } from '../../../application/usecases/resena/EditarResena'
import { EliminarResena } from '../../../application/usecases/resena/EliminarResena'
import { ToggleLikeResena } from '../../../application/usecases/resena/ToggleLikeResena'
import { CrearResenaPersonaje } from '../../../application/usecases/contenido/CrearResenaPersonaje'
import {
  ObtenerResenasRecientes,
  BuscarResenas,
  ObtenerResenasPorAnime,
  ObtenerResenasPorUsuario,
} from '../../../application/usecases/resena/ResenaQueryUseCases'

import {
  ListarNotificaciones,
  MarcarTodasLeidas,
  MarcarLeida,
} from '../../../application/usecases/notificacion/NotificacionUseCases'

import { CrearReporte } from '../../../application/usecases/reporte/CrearReporte'
import { ListarReportes } from '../../../application/usecases/reporte/ListarReportes'
import { ResolverReporte } from '../../../application/usecases/reporte/ResolverReporte'

// Comunidad
export const crearComunidad = new CrearComunidad(comunidadRepo)
export const editarComunidad = new EditarComunidad(comunidadRepo)
export const eliminarComunidad = new EliminarComunidad(comunidadRepo)
export const unirseComunidad = new UnirseComunidad(comunidadRepo)
export const salirComunidad = new SalirComunidad(comunidadRepo)
export const buscarComunidades = new BuscarComunidades(comunidadRepo)
export const listarPublicacionesComunidadDirecto = new ListarPublicacionesComunidadDirecto(
  comunidadRepo,
  usuarioRepo
)
export const crearPublicacionComunidad = new CrearPublicacionComunidad(comunidadRepo)
export const eliminarPublicacionComunidad = new EliminarPublicacionComunidad(comunidadRepo)
export const editarPublicacionComunidad = new EditarPublicacionComunidad(comunidadRepo)
export const votarEncuestaComunidad = new VotarEncuestaComunidad(comunidadRepo)
export const listarMiembrosComunidad = new ListarMiembrosComunidad(comunidadRepo)
export const expulsarMiembro = new ExpulsarMiembro(comunidadRepo)
export const cambiarRolMiembro = new CambiarRolMiembro(comunidadRepo)
export const comentarPublicacionComunidad = new ComentarPublicacionComunidad(comunidadRepo)
export const listarSolicitudes = new ListarSolicitudes(comunidadRepo)
export const responderSolicitud = new ResponderSolicitud(comunidadRepo)
export const listarComunidades = new ListarComunidades(comunidadRepo)
export const obtenerDetalleComunidad = new ObtenerDetalleComunidad(comunidadRepo)
export const obtenerEstadoMembresia = new ObtenerEstadoMembresia(comunidadRepo)

// Feed
export const obtenerFeed = new ObtenerFeed(usuarioRepo, resenaRepo, feedCache)
export const crearPublicacionFeed = new CrearPublicacionFeed(feedRepo, feedCache)
export const eliminarPublicacionFeed = new EliminarPublicacionFeed(feedRepo)
export const eliminarFeedResena = new EliminarFeedResena(feedRepo)
export const toggleLikePublicacion = new ToggleLikePublicacion(feedRepo, eventBus)
export const obtenerComentarios = new ObtenerComentarios(feedRepo, usuarioRepo)
export const obtenerComentariosPaginados = new ObtenerComentariosPaginados(feedRepo, usuarioRepo)
export const crearComentario = new CrearComentario(feedRepo, eventBus)
export const eliminarComentario = new EliminarComentario(feedRepo, feedCache)
export const toggleLikeComentario = new ToggleLikeComentario(feedRepo)

// Reseñas
export const crearResena = new CrearResena(resenaRepo, eventBus, animeRepo, obtenerDetalleAnime)

export const resenaCreadaHandler = new ResenaCreadaHandler(
  animeCache,
  feedCache,
  evaluadorLogros,
  logrosUseCases
)
eventBus.subscribe<ResenaCreadaEvent>('resena.creada', (e) => resenaCreadaHandler.handle(e))

export const editarResena = new EditarResena(resenaRepo)
export const eliminarResena = new EliminarResena(resenaRepo, animeRepo, animeCache)
export const toggleLikeResena = new ToggleLikeResena(resenaRepo, eventBus)
export const crearResenaPersonaje = new CrearResenaPersonaje(resenaPersonajeRepo)
export const obtenerResenasRecientes = new ObtenerResenasRecientes(resenaRepo)
export const buscarResenas = new BuscarResenas(resenaRepo)
export const obtenerResenasPorAnime = new ObtenerResenasPorAnime(resenaRepo)
export const obtenerResenasPorUsuario = new ObtenerResenasPorUsuario(resenaRepo)

// Notificaciones
export const listarNotificaciones = new ListarNotificaciones(notificacionRepo, usuarioRepo)
export const marcarTodasLeidas = new MarcarTodasLeidas(notificacionRepo)
export const marcarLeida = new MarcarLeida(notificacionRepo)

// Reportes
export const crearReporte = new CrearReporte(reporteRepo)
export const listarReportes = new ListarReportes(reporteRepo, usuarioRepo)
export const resolverReporte = new ResolverReporte(reporteRepo, usuarioRepo)

export const comunidadModule = {
  crearComunidad,
  editarComunidad,
  eliminarComunidad,
  unirseComunidad,
  salirComunidad,
  buscarComunidades,
  listarPublicacionesComunidadDirecto,
  crearPublicacionComunidad,
  eliminarPublicacionComunidad,
  editarPublicacionComunidad,
  votarEncuestaComunidad,
  listarMiembrosComunidad,
  expulsarMiembro,
  cambiarRolMiembro,
  comentarPublicacionComunidad,
  listarSolicitudes,
  responderSolicitud,
  listarComunidades,
  obtenerDetalleComunidad,
  obtenerEstadoMembresia,
  obtenerFeed,
  crearPublicacionFeed,
  eliminarPublicacionFeed,
  eliminarFeedResena,
  toggleLikePublicacion,
  obtenerComentarios,
  obtenerComentariosPaginados,
  crearComentario,
  eliminarComentario,
  toggleLikeComentario,
  crearResena,
  editarResena,
  eliminarResena,
  toggleLikeResena,
  crearResenaPersonaje,
  obtenerResenasRecientes,
  buscarResenas,
  obtenerResenasPorAnime,
  obtenerResenasPorUsuario,
  listarNotificaciones,
  marcarTodasLeidas,
  marcarLeida,
  crearReporte,
  listarReportes,
  resolverReporte,
}
