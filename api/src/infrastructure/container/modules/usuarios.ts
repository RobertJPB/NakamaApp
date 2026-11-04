import { usuarioRepo, suscripcionRepo, estadisticasRepo, eventBus } from '../repositories'
import { stripeService, supabaseAuthService } from '../services'
import { RegistrarUsuario } from '../../../application/usecases/usuario/RegistrarUsuario'
import { ActualizarPerfil } from '../../../application/usecases/usuario/ActualizarPerfil'
import { EliminarCuenta } from '../../../application/usecases/usuario/EliminarCuenta'
import { ToggleSeguir } from '../../../application/usecases/usuario/ToggleSeguir'
import {
  BloquearUsuario,
  DesbloquearUsuario,
  ListarBloqueados,
  ComprobarBloqueo,
} from '../../../application/usecases/usuario/Bloqueos'
import { ObtenerEstadisticasUsuario } from '../../../application/usecases/usuario/ObtenerEstadisticasUsuario'
import {
  ObtenerUsuarioActual,
  ObtenerPerfilUsuario,
  ListarSeguidores,
  ListarSiguiendo,
  BuscarUsuarios,
  ObtenerUsuariosSugeridos,
  ObtenerActividadUsuario,
  RegistrarDispositivoUsuario,
  ObtenerAvatarUsuario,
} from '../../../application/usecases/usuario/UsuarioQueryUseCases'

import { appLogger } from '../../logging/PinoLoggerAdapter'

import { AceptarTerminos } from '../../../application/usecases/usuario/AceptarTerminos'
import { ExportarDatosUsuario } from '../../../application/usecases/usuario/ExportarDatosUsuario'

export const registrarUsuario = new RegistrarUsuario(usuarioRepo)
export const actualizarPerfil = new ActualizarPerfil(usuarioRepo)
export const aceptarTerminos = new AceptarTerminos(usuarioRepo)
export const exportarDatosUsuario = new ExportarDatosUsuario(usuarioRepo)
export const eliminarCuenta = new EliminarCuenta(
  usuarioRepo,
  suscripcionRepo,
  stripeService,
  supabaseAuthService,
  appLogger
)
export const toggleSeguir = new ToggleSeguir(usuarioRepo, eventBus)
export const bloquearUsuario = new BloquearUsuario(usuarioRepo)
export const desbloquearUsuario = new DesbloquearUsuario(usuarioRepo)
export const listarBloqueados = new ListarBloqueados(usuarioRepo)
export const comprobarBloqueo = new ComprobarBloqueo(usuarioRepo)
export const obtenerEstadisticasUsuario = new ObtenerEstadisticasUsuario(
  estadisticasRepo,
  usuarioRepo
)

export const obtenerUsuarioActual = new ObtenerUsuarioActual(usuarioRepo)
export const obtenerPerfilUsuario = new ObtenerPerfilUsuario(usuarioRepo)
export const obtenerAvatarUsuario = new ObtenerAvatarUsuario(usuarioRepo)
export const listarSeguidores = new ListarSeguidores(usuarioRepo)
export const listarSiguiendo = new ListarSiguiendo(usuarioRepo)
export const buscarUsuarios = new BuscarUsuarios(usuarioRepo)
export const obtenerUsuariosSugeridos = new ObtenerUsuariosSugeridos(usuarioRepo)
export const obtenerActividadUsuario = new ObtenerActividadUsuario(usuarioRepo)
export const registrarDispositivoUsuario = new RegistrarDispositivoUsuario(usuarioRepo)

export const usuariosModule = {
  registrarUsuario,
  actualizarPerfil,
  aceptarTerminos,
  exportarDatosUsuario,
  eliminarCuenta,
  toggleSeguir,
  bloquearUsuario,
  desbloquearUsuario,
  listarBloqueados,
  comprobarBloqueo,
  obtenerEstadisticasUsuario,
  obtenerUsuarioActual,
  obtenerPerfilUsuario,
  obtenerAvatarUsuario,
  listarSeguidores,
  listarSiguiendo,
  buscarUsuarios,
  obtenerUsuariosSugeridos,
  obtenerActividadUsuario,
  registrarDispositivoUsuario,
}
